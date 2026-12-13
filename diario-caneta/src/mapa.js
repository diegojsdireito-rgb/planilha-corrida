// Locais de aplicação e desenhos do mapa do corpo. Só funções puras: recebem dados e devolvem texto SVG.
// Os ids antigos (abd-sd, abd-se, abd-id, abd-ie, coxa-d, coxa-e, braco-d, braco-e) continuam valendo.

// Regiões. "zone" é a mancha clicável no desenho geral (frente em x 0-200, costas em x 230-430);
// "w/h" é o tamanho do desenho ampliado. "bula": locais citados nas bulas das canetas.
export const REGIONS = [
  { id: 'abd', n: 'Abdômen', bula: true, zone: { cx: 100, cy: 172, rx: 31, ry: 27 }, w: 260, h: 236 },
  { id: 'coxa-d', n: 'Coxa direita', bula: true, zone: { cx: 79, cy: 268, rx: 13.5, ry: 32 }, w: 200, h: 252 },
  { id: 'coxa-e', n: 'Coxa esquerda', bula: true, zone: { cx: 121, cy: 268, rx: 13.5, ry: 32 }, w: 200, h: 252 },
  { id: 'braco-d', n: 'Braço direito', bula: true, zone: { cx: 47.5, cy: 124, rx: 7.5, ry: 21 }, w: 200, h: 244 },
  { id: 'braco-e', n: 'Braço esquerdo', bula: true, zone: { cx: 152.5, cy: 124, rx: 7.5, ry: 21 }, w: 200, h: 244 },
  { id: 'flanco-d', n: 'Flanco e glúteo direitos', bula: false, zone: { cx: 352, cy: 206, rx: 15, ry: 29 }, w: 220, h: 244 },
  { id: 'flanco-e', n: 'Flanco e glúteo esquerdos', bula: false, zone: { cx: 308, cy: 206, rx: 15, ry: 29 }, w: 220, h: 244 },
];
export const regionById = Object.fromEntries(REGIONS.map((r) => [r.id, r]));

function abdSites() {
  const cols = [[42, 'direito', true], [86, 'direito', false], [174, 'esquerdo', false], [218, 'esquerdo', true]];
  const rows = [[52, 'superior', 's'], [110, 'meio', 'm'], [168, 'inferior', 'i']];
  const out = [];
  rows.forEach(([y, row, k], ri) => cols.forEach(([x, lado, lat], ci) => {
    const id = `abd-${k}${lado[0]}${lat ? '2' : ''}`;
    const n = row === 'meio'
      ? `Abdômen ${lado}, ${lat ? 'lateral, na altura do umbigo' : 'ao lado do umbigo'}`
      : `Abdômen ${row} ${lado}${lat ? ', lateral' : ''}`;
    out.push({ id, r: 'abd', code: String(ri * 4 + ci + 1), n, x, y });
  }));
  return out;
}
function coxaSites(lado) {
  const r = `coxa-${lado}`, nome = lado === 'd' ? 'direita' : 'esquerda';
  const pos = [];
  [[58, 'alto'], [118, 'meio'], [178, 'baixo']].forEach(([y, alt]) => [72, 128].forEach((x) => {
    // De frente, o lado de fora da coxa direita fica à esquerda de quem olha.
    const lateral = lado === 'd' ? x === 72 : x === 128;
    pos.push({ x, y, alt, col: lateral ? 'lateral' : 'frente' });
  }));
  return pos.map((p, i) => ({ id: i === 0 ? r : `${r}-${i + 1}`, r, code: String(i + 1), n: `Coxa ${nome} ${i + 1} (${p.alt}, ${p.col})`, x: p.x, y: p.y }));
}
function bracoSites(lado) {
  const r = `braco-${lado}`, nome = lado === 'd' ? 'direito' : 'esquerdo';
  const pos = [];
  [[80, 'alto'], [152, 'baixo']].forEach(([y, alt]) => [78, 122].forEach((x) => {
    // Visto por trás, o lado de fora do braço direito fica à direita de quem olha.
    const externo = lado === 'd' ? x === 122 : x === 78;
    pos.push({ x, y, alt, col: externo ? 'externo' : 'interno' });
  }));
  return pos.map((p, i) => ({ id: i === 0 ? r : `${r}-${i + 1}`, r, code: String(i + 1), n: `Braço ${nome}, parte de trás ${i + 1} (${p.alt}, ${p.col})`, x: p.x, y: p.y }));
}
function flancoSites(lado) {
  const r = `flanco-${lado}`, nome = lado === 'd' ? 'direito' : 'esquerdo';
  const mx = (x) => (lado === 'd' ? x : 220 - x);
  return [
    { id: `flanco-${lado}-1`, code: 'F1', n: `Flanco ${nome} 1`, x: mx(104), y: 62 },
    { id: `flanco-${lado}-2`, code: 'F2', n: `Flanco ${nome} 2`, x: mx(160), y: 74 },
    { id: `gluteo-${lado}-1`, code: 'G1', n: `Glúteo ${nome}, parte alta 1`, x: mx(100), y: 168 },
    { id: `gluteo-${lado}-2`, code: 'G2', n: `Glúteo ${nome}, parte alta 2`, x: mx(156), y: 162 },
  ].map((s) => ({ ...s, r }));
}

export const SITES = [
  ...abdSites(), ...coxaSites('d'), ...coxaSites('e'), ...bracoSites('d'), ...bracoSites('e'), ...flancoSites('d'), ...flancoSites('e'),
];
export const siteById = Object.fromEntries(SITES.map((s) => [s.id, s]));
export const siteName = (id) => siteById[id]?.n || (id ? 'Local não identificado' : 'Local não informado');

// Ponto do desenho ampliado levado para a mancha da região no desenho geral.
export function toOverview(s) {
  const g = regionById[s.r], z = g.zone;
  return [z.cx + (s.x / g.w - 0.5) * 2 * z.rx * 0.82, z.cy + (s.y / g.h - 0.5) * 2 * z.ry * 0.82];
}

// ---------- Situação de cada local ----------
// lastUse: id -> data/hora ISO local da aplicação mais recente nele; lastSite: local da última aplicação.
export function siteStatus(id, lastUse, lastSite, now = Date.now(), restDays = 14) {
  if (id === lastSite) return 'last';
  const lu = lastUse[id];
  if (lu && (now - new Date(lu)) / 864e5 <= restDays) return 'rest';
  return 'available';
}

// Próximo local: troca de região a cada aplicação (só entre as da bula) e, dentro dela, o local parado há mais tempo.
export function suggest(lastUse, lastSite) {
  const lastRegion = siteById[lastSite]?.r;
  const regions = REGIONS.filter((r) => r.bula);
  const regionLast = (rid) => SITES.filter((s) => s.r === rid).reduce((m, s) => (lastUse[s.id] && lastUse[s.id] > m ? lastUse[s.id] : m), '');
  const pool = regions.filter((r) => r.id !== lastRegion);
  const region = pool.slice().sort((a, b) => (regionLast(a.id) < regionLast(b.id) ? -1 : regionLast(a.id) > regionLast(b.id) ? 1 : 0))[0] || regions[0];
  const sites = SITES.filter((s) => s.r === region.id);
  return sites.slice().sort((a, b) => ((lastUse[a.id] || '') < (lastUse[b.id] || '') ? -1 : (lastUse[a.id] || '') > (lastUse[b.id] || '') ? 1 : 0))[0].id;
}

// ---------- Desenhos ----------
// Contorno do lado esquerdo da figura (de quem olha), do pescoço até o meio das pernas; o outro lado é o espelho.
const HALF = [[91, 58], [90, 68], [78, 74], [62, 80], [50, 88], [45, 104], [43, 128], [41, 150], [39, 178], [37, 204], [33, 218], [34, 234], [41, 238], [46, 226], [47, 206], [50, 178], [53, 152], [57, 124], [61, 106], [64, 128], [67, 152], [70, 172], [68, 190], [64, 212], [63, 240], [66, 280], [70, 312], [68, 340], [72, 372], [76, 398], [72, 410], [80, 416], [92, 414], [91, 398], [90, 370], [91, 340], [92, 314], [94, 280], [97, 240]];
export const OUTLINE = (() => {
  const pts = [...HALF, [100, 226], ...HALF.slice().reverse().map(([x, y]) => [200 - x, y])];
  const n = pts.length, r = (v) => Math.round(v * 10) / 10;
  let d = `M${pts[0]}`;
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n], e = pts[(i + 2) % n];
    d += `C${r(b[0] + (c[0] - a[0]) / 6)},${r(b[1] + (c[1] - a[1]) / 6)} ${r(c[0] - (e[0] - b[0]) / 6)},${r(c[1] - (e[1] - b[1]) / 6)} ${c[0]},${c[1]}`;
  }
  return `${d}Z`;
})();
const mirror = (d) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (m, x, y) => `${Math.round((200 - x) * 10) / 10} ${y}`);
const both = (d) => `<path class="ln" d="${d}"/><path class="ln" d="${mirror(d)}"/>`;

function figure(ox, back) {
  const head = '<ellipse class="fig" cx="100" cy="34" rx="17" ry="21"/><path class="fig" d="M84 33 Q79 36 83 43Z M116 33 Q121 36 117 43Z"/>';
  const det = back
    ? '<path class="ln soft" d="M100 78 L100 206"/>' + both('M74 100 Q78 118 92 118') + both('M66 214 Q82 236 99 228') + both('M70 242 Q82 247 95 243') + both('M76 322 Q82 317 88 322')
    : both('M78 82 Q88 87 97 84') + both('M70 116 Q84 131 97 124') + '<path class="ln soft" d="M100 130 L100 200"/>' + both('M70 204 Q85 216 97 228') + both('M74 314 Q81 320 88 314') +
      '<ellipse class="navel" cx="100" cy="171" rx="2" ry="2.8"/>';
  return `<g transform="translate(${ox},0)"><path class="fig body" d="${OUTLINE}"/>${head}${det}</g>` +
    `<text class="figlbl" x="${ox + 100}" y="450" text-anchor="middle">${back ? 'Costas' : 'Frente'}</text>`;
}

// Desenho geral. opts.dot(site) devolve o texto SVG de cada ponto pequeno; opts.zone(region) as classes da mancha.
export function overviewSvg({ zoneClass = () => '', dot = () => '', zoneLabel = () => '' } = {}) {
  const zones = REGIONS.map((g) => {
    const z = g.zone;
    return `<g class="zone ${zoneClass(g)}" data-region="${g.id}" tabindex="0" role="button" aria-label="${g.n}">` +
      `<ellipse cx="${z.cx}" cy="${z.cy}" rx="${z.rx + 6}" ry="${z.ry + 6}" fill="transparent" stroke="none"/>` +
      `<ellipse class="zfill" cx="${z.cx}" cy="${z.cy}" rx="${z.rx}" ry="${z.ry}"/>${zoneLabel(g)}</g>`;
  }).join('');
  return figure(0, false) + figure(230, true) + zones + SITES.map(dot).join('');
}

// Desenho ampliado de uma região (sem os pontos).
export function zoomSvg(rid) {
  if (rid === 'abd') {
    return '<path class="fig body" d="M22 6 Q8 112 24 214 L236 214 Q252 112 238 6 Z"/>' +
      '<path class="ln" d="M28 18 Q130 66 232 18"/><path class="ln soft" d="M130 8 L130 210"/>' +
      '<path class="ln" d="M30 196 Q84 188 118 214"/><path class="ln" d="M230 196 Q176 188 142 214"/>' +
      '<circle class="avoid" cx="130" cy="110" r="30"/><ellipse class="navel" cx="130" cy="110" rx="4" ry="5.5"/>' +
      '<text class="sm" x="130" y="153" text-anchor="middle">evite 5 cm do umbigo</text>' +
      '<text class="sm" x="6" y="230">lado direito</text><text class="sm" x="254" y="230" text-anchor="end">lado esquerdo</text>';
  }
  if (rid.startsWith('coxa')) {
    const d = rid.endsWith('d');
    return '<path class="fig body" d="M38 8 Q100 -4 162 8 Q172 120 152 214 Q100 232 48 214 Q28 120 38 8 Z"/>' +
      '<ellipse class="ln" cx="100" cy="226" rx="30" ry="11"/>' +
      `<text class="sm" x="72" y="28" text-anchor="middle">${d ? 'lateral' : 'frente'}</text><text class="sm" x="128" y="28" text-anchor="middle">${d ? 'frente' : 'lateral'}</text>` +
      '<text class="sm" x="100" y="248" text-anchor="middle">joelho</text>';
  }
  if (rid.startsWith('braco')) {
    const d = rid.endsWith('d');
    return '<path class="fig body" d="M58 14 Q100 2 142 14 Q152 120 140 214 Q100 228 60 214 Q48 120 58 14 Z"/>' +
      '<ellipse class="ln" cx="100" cy="222" rx="26" ry="9"/><path class="ln soft" d="M100 40 Q96 120 100 200"/>' +
      '<text class="sm" x="100" y="11" text-anchor="middle">ombro</text><text class="sm" x="100" y="242" text-anchor="middle">cotovelo · vista de trás</text>' +
      `<text class="sm" x="78" y="116" text-anchor="middle">${d ? 'interno' : 'externo'}</text><text class="sm" x="122" y="116" text-anchor="middle">${d ? 'externo' : 'interno'}</text>`;
  }
  const d = rid.endsWith('d');
  const shapes = '<path class="fig body" d="M22 6 L150 6 Q190 56 196 108 Q216 168 202 228 L22 228 Z"/>' +
    '<path class="ln soft" d="M24 8 L24 226"/><path class="ln" d="M28 112 Q120 96 196 112"/><path class="ln" d="M24 128 Q130 116 192 150 Q208 196 186 228"/>';
  return `<g${d ? '' : ' transform="translate(220,0) scale(-1,1)"'}>${shapes}</g>` +
    `<text class="sm" x="${d ? 30 : 190}" y="22" text-anchor="${d ? 'start' : 'end'}">coluna · vista de trás</text>` +
    '<text class="sm" x="110" y="104" text-anchor="middle">cintura (flanco)</text><text class="sm" x="110" y="214" text-anchor="middle">glúteo, parte alta</text>' +
    '<text class="sm" x="110" y="242" text-anchor="middle">use só com orientação médica</text>';
}
