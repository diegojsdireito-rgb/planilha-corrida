import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../jogos/src/navio.js';
import * as M from '../jogos/src/navio-mundo.js';

test('navio: os portos têm cais plano, água funda na frente e vaga livre', () => {
  for (const p of M.PORTOS) {
    for (const [f, a] of [[-60, 0], [-150, 120], [-200, -180]]) { const q = M.doPorto(p, f, a); assert.ok(Math.abs(M.altura(q.x, q.z) - M.CAIS.alto) < 1, `${p.id} ${f} ${a}: ${M.altura(q.x, q.z)}`); }
    for (const [f, a] of [[8, 0], [60, 100], [200, -200], [500, 0], [700, 60]]) { const q = M.doPorto(p, f, a); assert.ok(M.altura(q.x, q.z) < -8, `${p.id} raso em ${f} ${a}`); }
    const v = M.vaga(p); assert.equal(N.invasao(v.x, v.z, v.rumo), 0); const s = N.saida(p); assert.equal(N.invasao(s.x, s.z, s.rumo), 0);
  }
});
test('navio: anda, vira e para como um navio (devagar), e a carga pesada deixa mais lento', () => {
  const n = N.novoNavio('azul'); n.x = 2000; n.z = -300; n.rumo = 0;
  for (let k = 0; k < 60 * 40; k++) N.passo(n, { maquina: 1, leme: 0 }, 1 / 60);
  assert.ok(n.vel > 12 && n.vel <= 13); const v = n.vel;
  let d = 0; for (; n.vel > 1; d += n.vel / 60) N.passo(n, { maquina: 0, leme: 0 }, 1 / 60);
  assert.ok(d > 40 && d < 150, `parou em ${d} m`);
  const p = N.novoNavio('azul'); p.x = 2000; p.z = -300; p.rumo = 0; p.peso = N.pesoDaCarga({ empresa: 'madeira' }, 16);
  for (let k = 0; k < 60 * 40; k++) N.passo(p, { maquina: 1, leme: 0 }, 1 / 60);
  assert.ok(p.vel < v - 1.5);
});
test('navio: encalhar e bater no cais conta uma batida e dá para sair', () => {
  const p = M.porto('azul'); const q = M.doPorto(p, 60, 0); const n = { ...N.novoNavio('azul'), x: q.x, z: q.z, rumo: -Math.PI / 2 }; let ev = [];
  for (let k = 0; k < 60 * 15; k++) ev.push(...N.passo(n, { maquina: 0.5, leme: 0 }, 1 / 60));
  assert.ok(ev.length >= 1 && ev.length <= 4, `${ev.length}`);
  for (let k = 0; k < 60 * 25; k++) N.passo(n, { maquina: -1, leme: 0 }, 1 / 60);
  assert.ok(M.noPorto(p, n.x, n.z).f > 70, 'saiu de ré');
});
function viajar(de, para, onda, passo) {
  const n = N.novoNavio(de); Object.assign(n, N.saida(M.porto(de)), { peso: 1 }); let t = 0; let maxI = 0;
  for (; t < 1100; t += passo) {
    const r = N.guiar(n, para, passo); N.passo(n, { maquina: r.dist > 650 ? 1 : r.dist > 190 ? 0.45 : 0.22, leme: Math.max(-1, Math.min(1, r.lado / 25)) }, passo, onda, t);
    maxI = Math.max(maxI, Math.abs(n.joga), Math.abs(n.arfa)); if (N.podeAtracar(n, para).ok) return { n, t, maxI, ok: true };
  }
  return { n, t, maxI, ok: false };
}
test('navio: entre todos os portos, seguindo a seta, a viagem dá certo sem bater', () => {
  for (const a of M.PORTOS) for (const b of M.PORTOS) if (a !== b) { const v = viajar(a.id, b.id, 1.1, 1 / 12); assert.ok(v.ok, `${a.id}→${b.id}: não chegou (${v.n.x | 0},${v.n.z | 0})`); assert.equal(v.n.batidas, 0, `${a.id}→${b.id}: bateu`); const o = N.ofertas(a.id, 3).find((q) => q.para === b.id && q.prazo); if (o) assert.ok(v.t < o.prazo - 20, `${a.id}→${b.id}: prazo ${o.prazo}, levou ${v.t | 0}`); }
});
test('navio: em todos os tempos o navio balança sem virar e chega', () => {
  for (const tp of M.TEMPOS) { const v = viajar('azul', 'serrano', tp.onda, 1 / 30); assert.ok(v.ok && v.n.batidas === 0, tp.id); assert.ok(v.maxI < 0.35, `inclinou ${v.maxI}`); }
});
test('navio: contratos levam a todos os portos', () => { const vistos = new Set(); for (let v = 0; v < 12; v++) for (const c of N.ofertas('azul', v)) vistos.add(c.para); assert.equal(vistos.size, M.PORTOS.length - 1); });
test('navio: contratos, pagamento e dados guardados', () => {
  for (let v = 0; v < 60; v++) for (const p of M.PORTOS) {
    const o = N.ofertas(p.id, v); assert.equal(o.length, 3); assert.deepEqual(o, N.ofertas(p.id, v));
    for (const c of o) { assert.ok(c.para !== c.de && c.caixas >= 8 && c.caixas <= N.NAVIO.lugares && c.paga > 20); assert.equal(N.pagamento(c).moedas, c.paga); assert.equal(N.pagamento(c).estrelas, 3); assert.ok(N.pagamento(c, { batidas: 30, tempo: 9999 }).moedas >= c.paga / 3); }
  }
  assert.deepEqual(N.normalizarDados({ porto: 'x', viagens: -3, tempo: 'sortear' }), { porto: 'azul', viagens: 0, estrelas: 0, caixas: 0, hora: 'manha', tempo: 'sortear', camera: 'perto', navio: 'gaivota', navios: ['gaivota'], feitas: [], portos: [], perfeitas: 0, noite: 0, pesca: { temporadas: 0, caranguejos: 0, estrelas: 0, recorde: 0, metas: 0, vitorias: 0, mel: [], feitas: [], especies: [], salva: null } });
  assert.equal(N.mesclarDados({ viagens: 2 }, { viagens: 5 }).viagens, 5);
});
test('navio: o guindaste não dá saltos, e cada caixa tem o seu lugar', () => {
  assert.equal(N.LUGARES.length, N.NAVIO.lugares); assert.equal(new Set(N.LUGARES.map((l) => `${l.x},${l.y},${l.z}`)).size, 24);
  for (const desc of [false, true]) {
    let ant = null; const total = 16;
    for (let i = 0; i < total; i++) { const k = desc ? total - 1 - i : i; for (let t = 0; t <= 1; t += 0.01) { const g = N.guindaste(k, t, desc, total); if (ant) assert.ok(Math.hypot(g.f - ant.f, g.y - ant.y) < 5, `${desc} ${k} ${t}`); ant = g; } }
  }
});

test('voz: o texto da tela vira texto de falar, e a voz brasileira vem primeiro', async () => {
  const { paraFalar, melhorVoz } = await import('../jogos/src/voz.js');
  assert.equal(paraFalar('Sabiá, livre decolagem pista 09. 🛫'), 'Sabiá, livre decolagem pista zero nove.');
  assert.equal(paraFalar('segure o botão <b>MANIVELA</b> com 20°'), 'segure o botão manivela com 20 graus');
  const v = (name, lang) => ({ name, lang, voiceURI: name });
  assert.equal(melhorVoz([v('Samantha', 'en-US'), v('Joana', 'pt-PT'), v('Eddy', 'pt-BR'), v('Luciana', 'pt_BR')]).name, 'Luciana');
  assert.equal(melhorVoz([v('Samantha', 'en-US')]), null);
});
test('dados do navio: entrada estranha vira padrão e a cópia não apaga o que já existe', () => {
  const d = N.normalizarDados({ porto: 'lua', viagens: -3, estrelas: 'x', hora: 9 }); assert.ok(d.porto); assert.ok(d.viagens >= 0); assert.ok(Number.isFinite(d.estrelas));
  assert.equal(N.mesclarDados(N.normalizarDados({ viagens: 8 }), { viagens: 3 }).viagens, 8);
});

test('fluidez: tablet desenha menos pontos por área, aparelho lento desce e o rápido não muda', async () => {
  const F = await import('../jogos/src/3d/fluidez.js');
  assert.equal(F.tetoDePontos(844, 390, 3), 2); const tab = F.tetoDePontos(1180, 820, 2); assert.ok(tab > 1 && tab < 1.3);
  const roda = (nome, custo, min = 1 / 60) => { let p = 1; let q = 1; let trocas = 0; const f = F.criarFluidez(nome, (a, b) => { p = a; q = b; trocas++; }); f.tamanho(1180, 820, 2); for (let t = 0, k = 0; t < 60; k++) { const d = Math.max(min, custo(p, q)) * (1 + 0.02 * Math.sin(k)); f.medir(d); t += d; } return { grau: f.grau(), trocas, final: custo(p, q) }; };
  assert.deepEqual([roda('t-rapido', () => 0.008).grau, roda('t-rapido2', () => 0.008).trocas], [0, 1]);
  const lento = roda('t-lento', (p, q) => 0.07 * (p / 1.2) ** 2 * (0.6 + 0.4 * q)); assert.ok(lento.final < 0.0225 && lento.trocas < 8);
  assert.equal(roda('t-energia', () => 0.01, 1 / 30).grau, 0); // travado em 30 por economia de energia: não estraga a imagem à toa
});

test('voz gravada: todas as falas do navio têm gravação, e os arquivos conferem', async () => {
  const { readFileSync, statSync } = await import('node:fs'); const V = await import('../jogos/src/voz.js'); const base = new URL('../jogos/vozes/', import.meta.url);
  const l = JSON.parse(readFileSync(new URL('navio.json', base), 'utf8')); const F = N.FALAS; const tem = (t, papel) => { for (const f of V.frasesDe(t, papel)) assert.ok(l[f.chave], `falta gravar: ${f.chave}`); };
  for (const p of M.PORTOS) { for (const k of ['contratos', 'bemVindo', 'pronto', 'chegando']) tem(F[k](p.id), 'radio'); tem(F.seuNavio(p.id, true), 'bordo'); }
  for (const p of M.PORTOS) for (let v = 0; v < 60; v++) for (const c of N.ofertas(p.id, v)) { tem(F.fechado(c.caixas, c.empresa), 'radio'); tem(F.entregue(c.paga, true), 'radio'); tem(F.entregue(N.pagamento(c, { batidas: 9, tempo: 9999 }).moedas, false), 'radio'); }
  for (const q of N.NAVIOS) { N.usarNavio(q.id); for (const p of M.PORTOS) for (let v = 0; v < 60; v++) for (const c of N.ofertas(p.id, v)) { tem(F.fechado(c.caixas, c.empresa), 'radio'); tem(F.entregue(c.paga + 10, true), 'radio'); } } N.usarNavio('gaivota');
  for (const k of ['naMao', 'perfeito', 'bom', 'quase', 'resto']) tem(F[k], 'radio'); tem(F.missao, 'bordo');
  for (const k of ['rebocador', 'encostar']) tem(F[k], 'radio'); for (const k of ['encostou', 'raso', 'boa', 'devagar']) tem(F[k], 'bordo');
  for (const j of ['navio', 'voo']) { const q = JSON.parse(readFileSync(new URL(`${j}.json`, base), 'utf8')); const tam = statSync(new URL(`${j}.bin`, base)).size; for (const [i, n] of Object.values(q)) assert.ok(n > 1000 && i + n <= tam); }
  const voo = JSON.parse(readFileSync(new URL('voo.json', base), 'utf8')); for (const t of ['Sabiá, vento 080° 8 nós, livre decolagem pista 09.', 'Condor, vento calmo, livre pouso pista 27. Trem embaixo?']) for (const f of V.frasesDe(t, 'radio')) assert.ok(voo[f.chave], f.chave);
  // toda fala fixa do instrutor e das missões, tenha ou não um desenhinho no fim
  for (const arq of ['voo-escola', 'voo-missoes']) for (const m of readFileSync(new URL(`../jogos/src/${arq}.js`, import.meta.url), 'utf8').matchAll(/falar\(\w+, '((?:[^'\\]|\\.)*)'/g)) for (const f of V.frasesDe(m[1].replace(/\\'/g, "'"), 'instrutor')) assert.ok(voo[f.chave], `falta gravar: ${f.chave}`);
});

test('frota: todo navio faz viagens entre os portos sem bater, e as caixas cabem no convés', () => {
  for (const q of N.NAVIOS) {
    N.usarNavio(q.id); assert.equal(N.LUGARES.length, q.lugares); assert.equal(new Set(N.LUGARES.map((l) => `${l.x},${l.y},${l.z}`)).size, q.lugares);
    for (const l of N.LUGARES) assert.ok(Math.abs(l.x) + 1.6 < q.boca / 2 && l.z - 4 > -q.comprimento / 2 + 4 && l.z + 4 < q.comprimento / 2 - 11 - 6);
    for (const p of M.PORTOS) { const n = N.novoNavio(p.id); assert.ok(N.invasao(n.x, n.z, n.rumo) <= 0, `${q.nome} não cabe em ${p.nome}`); for (const c of N.ofertas(p.id, 4)) assert.ok(c.caixas >= 4 && c.caixas <= q.lugares); }
    if (q.id !== 'gaivota') for (const [k, a] of M.PORTOS.entries()) for (const d of [1, 3]) { const b = M.PORTOS[(k + d) % M.PORTOS.length]; const v = viajar(a.id, b.id, 1.1, 1 / 12); assert.ok(v.ok && v.n.batidas === 0, `${q.nome} ${a.id}→${b.id}`); }
  }
  N.usarNavio('gaivota');
});
test('guindaste na mão: dá para acertar todas as caixas, nos dois sentidos, e soltar longe não dá bônus', () => {
  for (const q of N.NAVIOS) { N.usarNavio(q.id); for (const desc of [false, true]) for (let k = 0; k < q.lugares; k++) { const g = N.novoGancho(k, desc); let ev = null; let nota = null; for (let t = 0; t < 20 && ev !== 'pousou'; t += 1 / 30) { const falta = g.alvo - (g.f + g.v * 0.3); ev = N.moverGancho(g, Math.abs(falta) < 0.3 ? 0 : Math.sign(falta), 1 / 30); if (g.fase === 'leva' && Math.abs(g.f - g.alvo) < 0.45 && Math.abs(g.v) < 0.8) nota = N.soltarGancho(g); } assert.equal(ev, 'pousou'); assert.equal(nota.id, 'perfeito'); assert.ok(Math.abs(g.f - g.alvo) < 0.01); } }
  N.usarNavio('gaivota'); const g = N.novoGancho(0); while (g.fase === 'pega') N.moverGancho(g, 0, 0.05); assert.equal(N.soltarGancho(g).moedas, 0);
});
test('missões: cada uma pode ser cumprida, e só paga uma vez', () => {
  const d = N.normalizarDados({ viagens: 30, estrelas: 45, caixas: 300, perfeitas: 40, navios: ['marola', 'baleia'], portos: M.PORTOS.map((p) => p.id) }); const v = { empresa: 'frutas', para: 'vulcao', km: 6, caixas: 32, prazo: 300, tempo: 100, batidas: 0, hora: 'noite', clima: 'tempestade', navio: 'marola', perfeitos: 5 };
  N.conferirConquistas(d, v); N.conferirConquistas(d, { ...v, empresa: 'zum' }); assert.equal(d.feitas.length, N.CONQUISTAS.length); assert.equal(N.conferirConquistas(d, v).length, 0);
  assert.deepEqual(N.conferirConquistas(N.normalizarDados({}), null), []); const longe = Math.max(...M.PORTOS.flatMap((p) => [0, 1, 2, 3, 4, 5, 6, 7].flatMap((k) => N.ofertas(p.id, k).map((o) => o.km)))); assert.ok(longe > 5);
});
