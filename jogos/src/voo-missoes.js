// Céu Aberto: as missões especiais da Escola de Aviação, três para cada avião novo (Gavião,
// Albatroz e Condor). Funcionam como as lições (voo-escola.js): metas, falas do instrutor, estrelas e
// moedas, mas cada missão é com o seu avião. Sem 3D e sem tela, para dar para testar.
import * as V from './voo.js';
import * as mundo from './voo-mundo.js';
import { ferramentas, MOEDAS_POR_ESTRELA } from './voo-escola.js';
import { aviaoLiberado, aviao as dadosDoAviao, textoCadeado } from './voo-avioes.js';

const { falar, marcar, feito, terminar, falhar, contar } = ferramentas;
const RAD = Math.PI / 180;
const limitar = (v, a, b) => (v < a ? a : v > b ? b : v);
const difAng = (a, b) => ((((a - b) % 360) + 540) % 360) - 180;
const fmt = (n) => Math.round(n).toLocaleString('pt-BR');
const PE = (pes) => pes / V.PES;

// ---------- Os aros das manobras ----------
// Um aro: centro (x, y, z) em metros, dir = rumo de quem passa e incl = para cima (+90 = passar
// subindo na vertical, como na subida do looping). raio: o tamanho desenhado.
export function relativoAoAro3d(a, p) {
  const c = Math.cos((a.incl ?? 0) * RAD);
  const d = { x: Math.sin(a.dir * RAD) * c, y: Math.sin((a.incl ?? 0) * RAD), z: -Math.cos(a.dir * RAD) * c };
  const dx = p.x - a.x; const dy = p.y - a.y; const dz = p.z - a.z;
  const ao = dx * d.x + dy * d.y + dz * d.z;
  return { ao, fora: Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - ao * ao)), alto: dy };
}
const tolAro = (a) => (a.raio ?? 32) * 2.2; // passar até ~70 m do centro vale (o aro tem 32 m de raio)

// Looping: o Gavião entra a 3.000 pés para leste, puxa logo depois do aro de entrada e dá a volta
// por cima (uns 330 m de altura). Medido com o modelo do voo.js, com o manche quase todo puxado.
const X_LOOP = -6200; const Y_LOOP = PE(3000); const Z_LOOP = 3000;
export const AROS_LOOPING = [
  { x: X_LOOP, y: Y_LOOP, z: Z_LOOP, dir: 90, nome: 'Entrada' },
  { x: X_LOOP + 190, y: Y_LOOP + 170, z: Z_LOOP, dir: 90, incl: 90, nome: 'Subida' },
  { x: X_LOOP + 110, y: Y_LOOP + 290, z: Z_LOOP, dir: 270, nome: 'Topo' },
  { x: X_LOOP + 20, y: Y_LOOP + 170, z: Z_LOOP, dir: 270, incl: -90, nome: 'Descida' },
  { x: X_LOOP + 360, y: Y_LOOP - 40, z: Z_LOOP, dir: 90, nome: 'Saída' },
];
// Show aéreo: passagem de leste sobre a Vila do Porto, curva à direita sobre o mar e volta para oeste.
export const AROS_SHOW = [
  { x: 4150, y: PE(500), z: -4150, dir: 90, nome: 'Show 1' },
  { x: 5000, y: PE(500), z: -4150, dir: 90, nome: 'Show 2' },
  { x: 5950, y: PE(650), z: -3800, dir: 180, raio: 42, nome: 'Curva' },
  { x: 5150, y: PE(500), z: -3400, dir: 270, nome: 'Show 3' },
  { x: 4250, y: PE(500), z: -3400, dir: 270, nome: 'Show 4' },
];
// A vaga no píer da Base de Hidroavião: logo depois da ponta, de frente para ela.
// A vaga fica ao lado do píer, perto da ponta, do lado da raia (oeste): o Albatroz encosta de lado.
export const VAGA_PIER = (() => { const d = mundo.direcao(mundo.HIDRO.pier.rumo); return { x: mundo.PONTA_PIER.x - d.x * 8 + d.z * 11, z: mundo.PONTA_PIER.z - d.z * 8 - d.x * 11 }; })();
const LAGOA = mundo.LAGOS[0];

// ---------- As missões ----------
export const MISSOES = [
  {
    id: 'looping', aviao: 'gaviao', titulo: 'Looping', sub: 'uma volta por cima', icone: '➰',
    objetivo: 'Passar pelos aros que desenham um looping: entrada, subida, topo (de cabeça para baixo), descida e saída.',
    estrelas: ['Passar pelos aros', 'Sair no mesmo rumo', 'Sem perder altura'],
    metas: [['entrada', 'Motor todo e passe pelo aro de entrada'], ['topo', 'Manche todo puxado: passe pelo topo'], ['saida', 'Saia nivelado pelo último aro']],
  },
  {
    id: 'tonneau', aviao: 'gaviao', titulo: 'Tonneau', sub: 'uma volta de lado', icone: '🌀',
    objetivo: 'Girar o Gavião uma volta inteira em torno do próprio nariz, sem mudar de rumo nem de altura.',
    estrelas: ['Volta completa', 'Mesmo rumo (±15°)', 'Altitude (±150 pés)'],
    metas: [['nariz', 'Nariz um pouco acima do horizonte'], ['rolar', 'Manche todo para um lado: uma volta'], ['nivelar', 'Asas niveladas, no mesmo rumo']],
  },
  {
    id: 'show', aviao: 'gaviao', titulo: 'Show aéreo', sub: 'fumaça sobre a vila', icone: '🎆',
    objetivo: 'Com a fumaça ligada, passar pelos aros sobre a Vila do Porto e voltar pelo mar.',
    estrelas: ['Passar pelos aros', 'Fumaça em todos', 'Altura segura'],
    metas: [['fumaca', 'Ligue a FUMAÇA'], ['vila', 'Passe pelos aros sobre a vila'], ['curva', 'Curva à direita sobre o mar'], ['volta', 'Volte pelos últimos aros']],
  },
  {
    id: 'pouso-agua', aviao: 'albatroz', titulo: 'Primeiro pouso na água', sub: 'raia de boias', icone: '🌊',
    objetivo: 'Pousar o Albatroz na raia de boias da Base de Hidroavião, devagar e alinhado.',
    estrelas: ['Dentro da raia', 'Toque suave', 'Alinhado com as boias'],
    metas: [['alinhar', 'Alinhe com a raia de boias'], ['descer', 'Flaps e pouca potência: desça devagar'], ['tocar', 'Toque na água dentro da raia'], ['parar', 'Pare na água']],
  },
  {
    id: 'pier', aviao: 'albatroz', titulo: 'Táxi até o píer', sub: 'atracar devagar', icone: '⚓',
    objetivo: 'Andar na água com o Albatroz até o píer e parar bem na ponta, sem pressa.',
    estrelas: ['Chegou ao píer', 'Devagar (até 10 nós)', 'Parou na ponta'],
    metas: [['andar', 'Um pouco de potência: ande na água'], ['virar', 'Vire com o leme para o píer'], ['chegar', 'Chegue perto da ponta do píer'], ['parar', 'Tire a potência e pare']],
  },
  {
    id: 'lagoa', aviao: 'albatroz', titulo: 'Voo para a Lagoa Verde', sub: 'da baía para a lagoa', icone: '🏞️',
    objetivo: 'Decolar da raia de boias, voar até a Lagoa Verde, na Ilha Azul, e pousar nela.',
    estrelas: ['Pousou na lagoa', 'Toque suave', 'Parou longe da margem'],
    metas: [['decolar', 'Decole da raia de boias'], ['voar', 'Voe até a Lagoa Verde (oeste)'], ['tocar', 'Pouse na lagoa'], ['parar', 'Pare na água']],
  },
  {
    id: 'trem', aviao: 'condor', titulo: 'Trem de pouso', sub: 'recolher e baixar', icone: '⚙️',
    objetivo: 'Decolar com o Condor, recolher o trem na subida, baixar antes do pouso e pousar na Ilha Azul.',
    estrelas: ['Recolheu o trem na subida', 'Baixou o trem cedo', 'Pouso suave'],
    metas: [['decolar', 'Decole na pista 09'], ['recolher', 'Subindo: recolha o TREM'], ['subir', 'Suba a 1.500 pés'], ['baixar', 'Baixe o trem: 3 luzes verdes'], ['pousar', 'Pouse na Ilha Azul e pare']],
  },
  {
    id: 'viagem', aviao: 'condor', titulo: 'Viagem entre ilhas', sub: 'pista curta na serra', icone: '🏔️',
    objetivo: 'Levar o Condor da Ilha Azul até o Aeroporto da Serra, de pista curta, e parar antes do fim dela.',
    estrelas: ['Pousou na Serra', 'Toque suave', 'Parou com folga na pista'],
    metas: [['decolar', 'Decole na Ilha Azul'], ['viajar', 'Voe para a Serra (nordeste)'], ['baixar', 'Trem embaixo na aproximação'], ['pousar', 'Pouse na pista da Serra e pare']],
  },
  {
    id: 'um-motor', aviao: 'condor', titulo: 'Um motor só', sub: 'pane na subida', icone: '🔥',
    objetivo: 'Na subida, um motor vai parar. Segure o rumo com o leme, volte e pouse na Ilha Azul.',
    estrelas: ['Rumo mantido (±20°)', 'Pousou na pista', 'Pouso suave'],
    metas: [['decolar', 'Decole na pista 09'], ['rumo', 'Motor parado: segure o rumo com o leme'], ['voltar', 'Volte para a Ilha Azul'], ['pousar', 'Pouse com um motor só']],
  },
];
export const missao = (id) => MISSOES.find((m) => m.id === id) ?? MISSOES[0];
export const missoesDoAviao = (aviaoId) => MISSOES.filter((m) => m.aviao === aviaoId);
export const missaoLiberada = (licoes, id) => aviaoLiberado(missao(id).aviao, licoes);
export const cadeadoDaMissao = (id) => textoCadeado(missao(id).aviao);
export const nomeDoAviao = (id) => dadosDoAviao(missao(id).aviao).nome;

// Estrelas e moedas: como nas lições, 10 moedas por estrela nova.
export const moedasMissao = (antes, estrelas) => Math.max(0, estrelas - (antes ?? 0)) * MOEDAS_POR_ESTRELA;
export function registrarMissao(missoes, id, estrelas) {
  const r = V.normalizarMissoes(missoes);
  const antes = r[id] ?? 0;
  if (estrelas > antes) r[id] = limitar(Math.round(estrelas), 1, 3);
  return { missoes: r, moedas: moedasMissao(antes, estrelas), antes };
}
export function resumoMissoes(missoes) {
  const r = V.normalizarMissoes(missoes);
  const estrelas = Object.values(r).reduce((a, b) => a + b, 0);
  return { feitas: Object.keys(r).length, estrelas, total: MISSOES.length, max: MISSOES.length * 3 };
}

// ---------- Onde cada missão começa ----------
const CALMO = { tipo: 'calmo', direcao: 0, nos: 0, velocidade: 0, rajadas: 0, turbulencia: 0, semente: 4242 };
export const ALTURA_PANE_MOTOR = 500; // pés acima do chão: quando o motor do Condor para (missão "Um motor só")
export function preparoDaMissao(id) {
  const def = missao(id);
  const tipo = def.aviao;
  const base = { id, aviao: tipo, hora: 'manha', tempo: 'sol', vento: CALMO, camera: 'fora', protecaoEstol: true, aros: null, obstaculo: null, rota: null, motorPara: null };
  const noAr = (x, z, pes, rumo, nos, flaps = 0) => {
    const { av, potencia } = V.aviaoEmVoo({ x, z, altitude: PE(pes), rumo, velocidade: nos / V.KT, flaps, tipo });
    return { av, cmd: { potencia: Math.round(potencia * 100) / 100, flaps, freio: 0, trem: av.trem } };
  };
  const comeco = (onde, ap) => {
    const r = V.comecarVoo(onde, ap, V.ambienteDoVoo(CALMO), tipo);
    return { av: r.av, cmd: { potencia: r.cmd.potencia, flaps: r.cmd.flaps, freio: 0, trem: r.av.trem } };
  };
  switch (id) {
    case 'looping': return { ...base, ...noAr(X_LOOP - 1100, Z_LOOP, 3000, 90, 135), aros: AROS_LOOPING };
    case 'tonneau': return { ...base, ...noAr(-6500, 3000, 3000, 90, 130) };
    case 'show': return { ...base, ...noAr(2900, -4150, 550, 90, 125), aros: AROS_SHOW };
    case 'pouso-agua': return { ...base, ...comeco('ar', 'hidro') };
    case 'pier': {
      const r = comeco('pista', 'hidro');
      return { ...base, ...r, cmd: { ...r.cmd, potencia: 0, flaps: 0 } };
    }
    case 'lagoa': return { ...base, ...comeco('pista', 'hidro') };
    case 'trem': case 'viagem': case 'um-motor': {
      const r = comeco('pista', 'ilha-azul');
      return { ...base, ...r, cmd: { ...r.cmd, flaps: 1 } };
    }
    default: return preparoDaMissao('looping');
  }
}

// ---------- O estado de uma missão (igual ao de uma lição) ----------
export function novaMissao(id) {
  const def = missao(id);
  return {
    id, missao: true, n: null, t: 0, fase: 'inicio', versao: 0,
    metas: def.metas.map(([mid, texto]) => ({ id: mid, texto, feito: false })),
    fim: null, m: {}, alvo: null, destaque: false, extra: null,
  };
}

const TEXTO_PANE = {
  agua: (n) => `O ${n} encostou na água. Avião de rodas não pousa no mar!`,
  terreno: (n) => `O ${n} encostou no chão fora da hora. Vamos tentar de novo!`,
  'pouso-duro': (n) => `O pouso do ${n} foi forte demais. Desça mais devagar e puxe de leve pouco antes de encostar.`,
  predio: (n) => `O ${n} chegou perto demais de um prédio.`,
  arvore: (n) => `O ${n} raspou nas árvores.`,
  'terra-hidro': (n) => `O ${n} tem flutuadores: ele só pousa na água. Na terra, os flutuadores quebram!`,
  barriga: (n) => `O ${n} pousou de barriga: o trem estava recolhido! Baixe o TREM (3 luzes verdes) antes de pousar.`,
};
export const textoDaPane = (motivo, nome = 'avião') => (TEXTO_PANE[motivo] ?? TEXTO_PANE.terreno)(nome);
export const TITULO_PANE = { barriga: 'Pouso de barriga!', 'terra-hidro': 'Flutuador na terra!', agua: 'Na água!' };

// ---------- Acompanhar a missão ----------
// ctx: { av, info, eventos, dt, cmd: { potencia, flaps, freio, trem, fumaca } }. Devolve, como as
// lições: { fala }, { meta }, { torre }, { aro, bom }, { fim }. Na "Um motor só", para um motor.
export function acompanharMissao(L, ctx) {
  const s = [];
  if (L.fim) return s;
  const { av, eventos = [], dt = 0.1 } = ctx;
  L.t += dt;
  const pane = eventos.find((e) => e.tipo === 'pane') ?? (av.pane ? { motivo: av.pane.motivo } : null);
  if (pane) {
    const nome = V.tipoDe(av).nome;
    falhar(L, s, TITULO_PANE[pane.motivo] ?? `Ops! O ${nome} bateu`, textoDaPane(pane.motivo, nome), criteriosAgora(L, ctx));
    return s;
  }
  const f = ACOMPANHAR[L.id];
  if (f) f(L, { cmd: {}, ...ctx }, s);
  return s;
}
// os critérios que dá para mostrar quando a missão acaba no meio
function criteriosAgora(L) {
  return missao(L.id).estrelas.map((t) => [t, false]);
}

// Segue uma lista de aros: o atual ou um dos próximos; devolve o índice do aro cruzado (ou -1).
function seguirAros(L, aros, av, s, { fumaca = null } = {}) {
  const m = L.m;
  m.rel ??= aros.map(() => null); m.passou ??= aros.map(() => null); m.k ??= 0; m.comFumaca ??= 0;
  for (let j = m.k; j < aros.length; j++) {
    const r = relativoAoAro3d(aros[j], av.p);
    const antes = m.rel[j];
    m.rel[j] = r;
    if (antes && antes.ao < 0 && r.ao >= 0 && r.fora < 600) {
      const bom = r.fora <= tolAro(aros[j]);
      for (let k = m.k; k < j; k++) if (m.passou[k] === null) m.passou[k] = false;
      m.passou[j] = bom;
      if (bom && fumaca) m.comFumaca++;
      m.k = j + 1; L.versao++;
      s.push({ aro: j, bom });
      return { j, bom, r };
    }
  }
  return null;
}
const bonsAros = (m) => (m.passou ?? []).filter((x) => x).length;
const fimDoTempo = (L, s, limite, dica, crit) => { if (L.t > limite) { falhar(L, s, 'O tempo acabou', dica, crit); return true; } return false; };

// A nota de um toque: na pista de um aeroporto ou na água.
function notaDoToque(ev, ap = null) {
  if (ev.agua) return V.notaNaAgua(ev);
  const a = ap ?? mundo.aeroportoMaisPerto(ev.x, ev.z).ap;
  const pos = mundo.naPista(a, ev.x, ev.z);
  return { ...V.notaDoPouso({ vs: ev.vs, desvio: pos.desvio, naPista: pos.naPista, inclinacao: ev.inclinacao }), ap: a.id, aeroporto: a.nome };
}
const suave = (nota) => nota && nota.toque !== 'duro' && nota.fpm < 450;

const ACOMPANHAR = {
  // Gavião: looping pelos aros
  looping(L, ctx, s) {
    const { av, info } = ctx;
    const m = L.m;
    if (L.fase === 'inicio') {
      L.fase = 'voando'; Object.assign(m, { giro: 0, puxou: false, saida: null });
      falar(s, 'Missão Looping! O Gavião aguenta voar de cabeça para baixo.');
      falar(s, 'Motor todo, asas niveladas. Logo depois do primeiro aro, puxe o manche TODO e segure.');
      falar(s, 'Lá em cima o céu fica embaixo: continue puxando até voltar a ver o mar na frente!');
    }
    if (feito(L, 'entrada')) m.giro += info.taxaArfagem * ctx.dt;
    const p = seguirAros(L, AROS_LOOPING, av, s);
    if (p) {
      if (p.j === 0) marcar(L, 'entrada', s, 'Agora! Puxe tudo e segure!');
      else if (p.j === 1) falar(s, p.bom ? 'Subindo na vertical! Continue puxando.' : 'Continue puxando!');
      else if (p.j === 2) marcar(L, 'topo', s, 'De cabeça para baixo no topo! 🙃 Puxe mais um pouco.');
      else if (p.j === 3) falar(s, 'Descendo! Agora vá soltando devagar para sair nivelado.');
      else if (p.j === 4) {
        if (!feito(L, 'topo') && m.giro < 270) {
          falhar(L, s, 'Faltou o looping!', 'O Gavião passou reto. Depois do primeiro aro, puxe o manche todo e segure até dar a volta.', critLooping(m, info));
          return;
        }
        marcar(L, 'saida', s, 'Looping completo! 🎉');
        m.saida = { rumo: info.rumo, altitude: info.altitude };
        const crit = critLooping(m, info);
        terminar(L, s, { estrelas: contar(crit), criterios: crit });
        return;
      }
    }
    // passou do último aro sem cruzar o plano dele (saiu de lado): termina quando nivelar
    if (feito(L, 'topo') && m.giro > 320 && Math.abs(info.arfagem) < 12 && Math.abs(info.inclinacao) < 30 && m.k < AROS_LOOPING.length && relativoAoAro3d(AROS_LOOPING[4], av.p).ao > 80) {
      marcar(L, 'saida', s, 'Looping completo, mas passou longe do último aro.');
      m.saida = { rumo: info.rumo, altitude: info.altitude };
      const crit = critLooping(m, info);
      terminar(L, s, { estrelas: Math.max(1, contar(crit)), criterios: crit });
      return;
    }
    if (info.alturaSolo < 1000 && !av.noChao) { falhar(L, s, 'Baixo demais!', 'Acrobacia só bem alto: o looping começa a 3.000 pés.', critLooping(m, info)); return; }
    if (m.k === 0 && relativoAoAro3d(AROS_LOOPING[0], av.p).ao > 500) { falhar(L, s, 'Passou longe!', 'O looping começa no primeiro aro: voe reto para ele, a 3.000 pés.', critLooping(m, info)); return; }
    fimDoTempo(L, s, 120, 'Voe para o aro de entrada e puxe tudo logo depois dele.', critLooping(m, info));
  },

  // Gavião: tonneau (uma volta de lado)
  tonneau(L, ctx, s) {
    const { info } = ctx;
    const m = L.m;
    if (L.fase === 'inicio') {
      L.fase = 'nariz'; Object.assign(m, { giro: 0, rumo0: null, alt0: null, maxRumo: 0, maxAlt: 0, tRolando: 0, estavel: 0 });
      falar(s, 'Missão Tonneau: uma volta inteira de lado, como um parafuso.');
      falar(s, 'Primeiro levante o nariz um pouquinho, uns 10° acima do horizonte.');
    }
    if (L.fase === 'nariz' && info.arfagem > 6) {
      marcar(L, 'nariz', s, 'Isso! Agora manche TODO para um lado e segure até dar a volta.');
      L.fase = 'pronto';
    }
    if (L.fase === 'pronto' && Math.abs(info.inclinacao) > 20) { L.fase = 'rolando'; m.rumo0 = info.rumo; m.alt0 = info.altitude; m.giro = 0; }
    if (L.fase === 'rolando' || L.fase === 'saindo') {
      m.giro += info.taxaRolagem * ctx.dt;
      m.maxRumo = Math.max(m.maxRumo, Math.abs(difAng(info.rumo, m.rumo0)));
      m.maxAlt = Math.max(m.maxAlt, Math.abs(info.altitude - m.alt0));
    }
    if (L.fase === 'rolando') {
      m.tRolando += ctx.dt;
      if (Math.abs(m.giro) > 180 && !m.meio) { m.meio = true; falar(s, 'De cabeça para baixo… continue!'); }
      if (Math.abs(m.giro) >= 330) { marcar(L, 'rolar', s, 'Volta completa! Solte o manche e nivele as asas.'); L.fase = 'saindo'; }
      else if (m.tRolando > 12) { falhar(L, s, 'Faltou girar', 'Para o tonneau, segure o manche todo para o lado até as asas darem a volta inteira.', critTonneau(m, false)); return; }
    }
    if (L.fase === 'saindo') {
      m.estavel = Math.abs(info.inclinacao) < 8 ? m.estavel + ctx.dt : 0;
      if (m.estavel > 1.5) {
        marcar(L, 'nivelar', s);
        const crit = critTonneau(m, true);
        falar(s, crit[1][1] ? 'Saiu no mesmo rumo. Que tonneau! 👏' : 'Tonneau feito! Da próxima, segure o rumo durante a volta.');
        terminar(L, s, { estrelas: contar(crit), criterios: crit });
        return;
      }
    }
    if (info.alturaSolo < 1000) { falhar(L, s, 'Baixo demais!', 'Acrobacia só bem alto: suba para 3.000 pés.', critTonneau(m, false)); return; }
    fimDoTempo(L, s, 120, 'Levante o nariz uns 10° e ponha o manche todo para um lado.', critTonneau(m, false));
  },

  // Gavião: show aéreo com fumaça
  show(L, ctx, s) {
    const { av, info, cmd } = ctx;
    const m = L.m;
    if (L.fase === 'inicio') {
      L.fase = 'show'; Object.assign(m, { minAltura: Infinity, avisoFumaca: 0 });
      falar(s, 'Missão Show aéreo! O povo da Vila do Porto está olhando para cima. 🎉');
      falar(s, 'Ligue a FUMAÇA e passe pelos aros: dois sobre a vila, uma curva à direita sobre o mar e dois na volta.');
      s.push({ torre: 'Gavião, show liberado sobre a Vila do Porto. Mínimo de 300 pés!' });
    }
    if (cmd.fumaca) marcar(L, 'fumaca', s, 'Que fumaça bonita! Agora os aros.');
    if (!av.noChao) m.minAltura = Math.min(m.minAltura, info.alturaSolo);
    m.avisoFumaca -= ctx.dt;
    const prox = AROS_SHOW[m.k ?? 0];
    if (prox && !cmd.fumaca && m.avisoFumaca <= 0 && Math.hypot(prox.x - av.p.x, prox.z - av.p.z) < 700) { m.avisoFumaca = 10; falar(s, 'A fumaça está desligada! Toque em FUMAÇA para o público ver.'); }
    const p = seguirAros(L, AROS_SHOW, av, s, { fumaca: !!cmd.fumaca });
    if (p) {
      if (p.j === 1) marcar(L, 'vila', s, 'Passagem sobre a vila! Agora curva à direita, subindo um pouco.');
      else if (p.j === 2) marcar(L, 'curva', s, 'Boa curva! Volte para oeste, para os últimos aros.');
      else if (p.j === 4) {
        marcar(L, 'volta', s);
        const crit = critShow(m);
        falar(s, 'Que show! A vila inteira aplaudiu. 👏');
        terminar(L, s, { estrelas: contar(crit), criterios: crit });
        return;
      } else if (!p.bom) falar(s, 'Passou longe desse aro. Mire no próximo!');
    }
    if (info.alturaSolo < 150 && !av.noChao) { falhar(L, s, 'Baixo demais!', 'Show aéreo tem altura mínima: nunca abaixo de 300 pés sobre a vila.', critShow(m)); return; }
    fimDoTempo(L, s, 240, 'Siga os aros: o próximo aparece na fita de cima, com a seta amarela.', critShow(m));
  },

  // Albatroz: pouso na raia de boias
  'pouso-agua'(L, ctx, s) {
    const { av, info, cmd } = ctx;
    const m = L.m;
    if (L.fase === 'inicio') {
      L.fase = 'final'; Object.assign(m, { toque: null, nota: null, parado: 0 });
      falar(s, 'Missão Primeiro pouso na água! O Albatroz tem flutuadores no lugar das rodas.');
      falar(s, 'Lá na frente estão as boias amarelas da raia. Alinhe com elas, flaps embaixo e pouca potência.');
      falar(s, 'Na água não tem PAPI: desça devagar, uns 300 pés por minuto, e toque com o nariz um pouco acima.');
      s.push({ torre: 'Albatroz, raia 06 livre para pouso, água calma.' });
    }
    const r = mundo.naRaia(av.p.x, av.p.z);
    if (!feito(L, 'alinhar') && Math.abs(r.lado) < 40 && Math.abs(difAng(info.rumo, mundo.RAIA.rumo)) < 15) marcar(L, 'alinhar', s, 'Alinhado com as boias!');
    if (!feito(L, 'descer') && info.flaps >= 19 && (cmd.potencia ?? 1) < 0.6) marcar(L, 'descer', s, 'Isso, flaps e pouca potência. Devagar…');
    for (const ev of ctx.eventos) {
      if (ev.tipo === 'toque' && !m.toque) {
        m.toque = ev; m.nota = notaDoToque(ev);
        const raia = mundo.naRaia(ev.x, ev.z);
        m.naRaia = raia.naRaia; m.desvio = raia.lado;
        L.fase = 'correndo';
        marcar(L, 'tocar', s, raia.naRaia ? 'Splash! Tocou na raia. Potência toda para trás.' : 'Tocou na água, mas fora das boias. Potência toda para trás.');
      }
    }
    if (L.fase === 'correndo' && info.velocidadeSolo < 3) {
      m.parado += ctx.dt;
      if (m.parado > 1) {
        marcar(L, 'parar', s);
        const crit = critPousoAgua(m);
        falar(s, 'Primeiro pouso na água! O Albatroz está boiando. 🌊');
        terminar(L, s, { estrelas: Math.max(1, contar(crit)), criterios: crit });
        return;
      }
    } else m.parado = 0;
    fimDoTempo(L, s, 300, 'Siga para as boias e pouse: flaps, pouca potência e descida suave.', critPousoAgua(m));
  },

  // Albatroz: táxi na água até o píer
  pier(L, ctx, s) {
    const { av, info, cmd } = ctx;
    const m = L.m;
    if (L.fase === 'inicio') {
      L.fase = 'taxi'; Object.assign(m, { maxKt: 0, d0: dist(av.p, VAGA_PIER), parado: 0, avisoRapido: 0, dMin: Infinity });
      falar(s, 'Missão Táxi até o píer! Na água o Albatroz não tem freio: ele para sozinho quando tira a potência.');
      falar(s, 'O píer de madeira fica à direita, lá na frente. Pouca potência (uns 20%) e vire com o LEME.');
    }
    const d = dist(av.p, VAGA_PIER);
    m.dMin = Math.min(m.dMin, d);
    const kt = info.velocidadeSolo;
    m.maxKt = Math.max(m.maxKt, kt);
    m.avisoRapido -= ctx.dt;
    if (kt > 9 && m.avisoRapido <= 0) { m.avisoRapido = 8; falar(s, 'Devagar! Na água, perto do píer, no máximo 10 nós.'); }
    if (kt > 2) marcar(L, 'andar', s, 'Andando na água! Agora aponte para a ponta do píer.');
    const rumoVaga = mundo.rumoAte(av.p, VAGA_PIER);
    if (feito(L, 'andar') && Math.abs(difAng(info.rumo, rumoVaga)) < 20 && d < m.d0 - 30) marcar(L, 'virar', s, 'Isso, apontado para o píer.');
    if (d < 60) marcar(L, 'chegar', s, 'Chegando! Tire a potência e deixe o Albatroz parar sozinho.');
    if (feito(L, 'chegar') && kt < 0.8) {
      m.parado += ctx.dt;
      if (m.parado > 1.5) {
        marcar(L, 'parar', s);
        const crit = critPier(m, d);
        falar(s, d <= 20 ? 'Atracado bem na ponta do píer! ⚓' : 'Parou perto do píer. Dava para chegar mais pertinho.');
        terminar(L, s, { estrelas: contar(crit), criterios: crit });
        return;
      }
    } else m.parado = 0;
    if (kt > 25 || (!av.noChao && av.decolou)) { falhar(L, s, 'Rápido demais!', 'Isto é um táxi: perto do píer, pouca potência e devagar.', critPier(m, d)); return; }
    if (feito(L, 'chegar') && d > 150) { falhar(L, s, 'Passou do píer!', 'Perto do píer, tire a potência cedo: na água o avião demora para parar.', critPier(m, d)); return; }
    void cmd;
    fimDoTempo(L, s, 360, 'Pouca potência e o leme para virar: o píer fica a leste da raia.', critPier(m, d));
  },

  // Albatroz: da raia de boias para a Lagoa Verde
  lagoa(L, ctx, s) {
    const { av, info } = ctx;
    const m = L.m;
    if (L.fase === 'inicio') {
      L.fase = 'decolagem'; Object.assign(m, { toque: null, nota: null, parado: 0 });
      falar(s, 'Missão Voo para a Lagoa Verde! Ela fica no meio da Ilha Azul, a oeste daqui.');
      falar(s, 'Decole na raia: potência toda, manche um pouquinho puxado para o nariz não afundar.');
      s.push({ torre: 'Albatroz, raia 06 livre para decolagem. Boa viagem até a lagoa!' });
    }
    if (av.decolou && !av.noChao && info.alturaSolo > 100) marcar(L, 'decolar', s, 'Decolamos da água! A lagoa fica a oeste: siga a seta da fita de cima.');
    const dl = Math.hypot(av.p.x - LAGOA.x, av.p.z - LAGOA.z);
    if (feito(L, 'decolar') && dl < 2500) marcar(L, 'voar', s, 'A Lagoa Verde está logo ali! Pouse nela pelo lado mais plano (leste), devagar.');
    for (const ev of ctx.eventos) {
      if (ev.tipo === 'toque' && av.decolou && !m.toque) {
        m.toque = ev;
        const naLagoa = ev.agua && Math.hypot(ev.x - LAGOA.x, ev.z - LAGOA.z) < LAGOA.r;
        if (!naLagoa) { falhar(L, s, 'Esta não é a lagoa!', 'O Albatroz pousou na água, mas longe da Lagoa Verde. Ela fica no meio da Ilha Azul.', critLagoa(m, false)); return; }
        m.nota = notaDoToque(ev);
        L.fase = 'correndo';
        marcar(L, 'tocar', s, 'Na Lagoa Verde! Potência toda para trás.');
      }
    }
    if (L.fase === 'correndo' && info.velocidadeSolo < 3) {
      m.parado += ctx.dt;
      if (m.parado > 1) {
        marcar(L, 'parar', s);
        m.margem = LAGOA.r - Math.hypot(av.p.x - LAGOA.x, av.p.z - LAGOA.z);
        const crit = critLagoa(m, true);
        falar(s, 'Da baía para a lagoa! Os patos nem se assustaram. 🦆');
        terminar(L, s, { estrelas: contar(crit), criterios: crit });
        return;
      }
    } else m.parado = 0;
    fimDoTempo(L, s, 900, 'A Lagoa Verde fica a oeste, no meio da Ilha Azul: siga a seta e pouse nela.', critLagoa(m, false));
  },

  // Condor: recolher e baixar o trem
  trem(L, ctx, s) {
    const { av, info } = ctx;
    const m = L.m;
    const AP = mundo.ILHA_AZUL;
    if (L.fase === 'inicio') {
      L.fase = 'decolagem'; Object.assign(m, { recolheuEm: null, baixouA: null, toque: null, nota: null, parado: 0, avisoTrem: 0 });
      falar(s, 'Missão Trem de pouso! O Condor guarda as rodas dentro das asas para voar mais rápido.');
      falar(s, 'Decole na 09. Quando estiver subindo, toque em TREM para recolher.');
      s.push({ torre: 'Condor, livre decolagem pista 09. Depois, volte para pouso na Ilha Azul.' });
    }
    if (av.decolou && !av.noChao && info.alturaSolo > 50) marcar(L, 'decolar', s, 'Subindo! Agora recolha o TREM.');
    if (feito(L, 'decolar') && !feito(L, 'recolher') && av.trem < 0.02) { m.recolheuEm = info.alturaSolo; marcar(L, 'recolher', s, 'Trem recolhido: o Condor ficou mais liso e mais rápido.'); }
    if (feito(L, 'decolar') && info.altitude > 1450) marcar(L, 'subir', s, 'Pronto, 1.500 pés. Volte para a Ilha Azul e prepare o pouso.');
    const dPista = Math.hypot(av.p.x - AP.pista.x, av.p.z - AP.pista.z);
    if (feito(L, 'recolher') && !feito(L, 'baixar') && av.trem > 0.98) { m.baixouA = dPista; marcar(L, 'baixar', s, 'Trem embaixo, 3 luzes verdes. Agora é pousar.'); }
    m.avisoTrem -= ctx.dt;
    if (feito(L, 'subir') && !feito(L, 'baixar') && dPista < 3000 && m.avisoTrem <= 0) { m.avisoTrem = 12; falar(s, 'Perto da pista: está na hora de baixar o TREM!'); }
    for (const ev of ctx.eventos) {
      if (ev.tipo === 'toque' && av.decolou && !m.toque) {
        m.toque = ev; m.nota = notaDoToque(ev, AP); L.fase = 'correndo';
        if (!m.nota.naPista) { falhar(L, s, 'Fora da pista!', 'O Condor precisa de pista: volte para a Ilha Azul.', critTrem(m)); return; }
      }
    }
    if (L.fase === 'correndo' && info.velocidadeSolo < 3) {
      m.parado += ctx.dt;
      if (m.parado > 1) {
        marcar(L, 'pousar', s);
        const crit = critTrem(m);
        falar(s, 'Subiu, recolheu, baixou e pousou: o trem do Condor não tem segredo para você! 👏');
        terminar(L, s, { estrelas: contar(crit), criterios: crit });
        return;
      }
    } else m.parado = 0;
    fimDoTempo(L, s, 720, 'Decole, recolha o trem, suba a 1.500 pés, volte, baixe o trem e pouse.', critTrem(m));
  },

  // Condor: Ilha Azul → Serra
  viagem(L, ctx, s) {
    const { av, info } = ctx;
    const m = L.m;
    const AP = mundo.aeroporto('serra');
    if (L.fase === 'inicio') {
      L.fase = 'decolagem'; Object.assign(m, { toque: null, nota: null, parado: 0, avisoTrem: 0 });
      falar(s, 'Missão Viagem entre ilhas! Vamos levar o Condor até o Aeroporto da Serra.');
      falar(s, 'A pista de lá é curta (600 m) e fica no alto, num platô. Chegue devagar, a 85 nós, com flaps todos.');
      s.push({ torre: 'Condor, livre decolagem pista 09, boa viagem até a Serra.' });
    }
    if (av.decolou && !av.noChao && info.alturaSolo > 300) marcar(L, 'decolar', s, 'Decolamos! A Serra fica a nordeste: siga a seta da fita de cima.');
    const d = Math.hypot(av.p.x - AP.pista.x, av.p.z - AP.pista.z);
    if (feito(L, 'decolar') && d < 7000) marcar(L, 'viajar', s, 'A Serra está perto! Pista 11: entre pelo oeste, alinhado.');
    if (feito(L, 'viajar') && av.trem > 0.98 && d < 5000) marcar(L, 'baixar', s, 'Trem embaixo. Flaps todos e 85 nós.');
    m.avisoTrem -= ctx.dt;
    if (feito(L, 'viajar') && av.trem < 0.98 && d < 4000 && m.avisoTrem <= 0) { m.avisoTrem = 12; falar(s, 'Baixe o TREM!'); }
    for (const ev of ctx.eventos) {
      if (ev.tipo === 'toque' && av.decolou && !m.toque) {
        m.toque = ev; m.nota = notaDoToque(ev, AP); L.fase = 'correndo';
        if (!m.nota.naPista) { falhar(L, s, 'Fora da pista!', 'O Condor precisa pousar na pista da Serra.', critViagem(m, false)); return; }
      }
    }
    if (L.fase === 'correndo') {
      const pos = mundo.naPista(AP, av.p.x, av.p.z);
      if (!pos.naPista && info.velocidadeSolo > 3) { falhar(L, s, 'Saiu da pista!', 'A pista da Serra é curta: toque logo no começo dela e freie forte.', critViagem(m, false)); return; }
      if (info.velocidadeSolo < 3) {
        m.parado += ctx.dt;
        if (m.parado > 1) {
          marcar(L, 'pousar', s);
          m.sobra = AP.pista.comprimento / 2 - Math.abs(pos.ao);
          const crit = critViagem(m, true);
          falar(s, 'Chegamos à Serra! Pousar o Condor nessa pista curta é para poucos. 🏔️');
          terminar(L, s, { estrelas: contar(crit), criterios: crit });
          return;
        }
      } else m.parado = 0;
    }
    fimDoTempo(L, s, 1080, 'Siga a seta até a Serra e pouse na pista 11.', critViagem(m, false));
  },

  // Condor: um motor para na subida
  'um-motor'(L, ctx, s) {
    const { av, info } = ctx;
    const m = L.m;
    const AP = mundo.ILHA_AZUL;
    if (L.fase === 'inicio') {
      L.fase = 'decolagem'; Object.assign(m, { rumo0: null, tPane: 0, maxRumo: 0, toque: null, nota: null, parado: 0 });
      falar(s, 'Missão Um motor só. Hoje, na subida, um dos motores vai parar. Sem susto: o Condor voa com um.');
      falar(s, 'Quando parar, o avião vai querer virar para o lado do motor parado. Segure o rumo com o LEME do outro lado.');
      s.push({ torre: 'Condor, livre decolagem pista 09.' });
    }
    if (av.decolou && !av.noChao && info.alturaSolo > 50) marcar(L, 'decolar', s);
    if (L.fase === 'decolagem' && feito(L, 'decolar') && info.alturaSolo > ALTURA_PANE_MOTOR) {
      av.motorFalho = 0; L.fase = 'pane'; m.rumo0 = info.rumo; L.versao++;
      s.push({ panemotor: 0 });
      falar(s, 'O motor da esquerda parou! 🔥 Leme para a DIREITA para segurar o rumo. Nariz um pouco para baixo: 100 nós.');
      s.push({ torre: 'Condor, entendido o motor parado. Pista 27 livre, volte quando puder.' });
    }
    if (L.fase === 'pane') {
      m.tPane += ctx.dt;
      m.maxRumo = Math.max(m.maxRumo, Math.abs(difAng(info.rumo, m.rumo0)));
      if (m.tPane > 15) {
        marcar(L, 'rumo', s, m.maxRumo <= 20 ? 'Rumo firme com um motor só! Agora volte para a Ilha Azul.' : 'O Condor virou bastante, mas está voando. Agora volte para a Ilha Azul.');
        L.fase = 'voltar';
      }
    }
    const dPista = Math.hypot(av.p.x - AP.pista.x, av.p.z - AP.pista.z);
    if (L.fase === 'voltar' && dPista > 2500) m.longe = true;
    if (L.fase === 'voltar' && m.longe && dPista < 2500) marcar(L, 'voltar', s, 'Perto da pista: trem embaixo e potência no motor bom.');
    for (const ev of ctx.eventos) {
      if (ev.tipo === 'toque' && av.decolou && !m.toque) {
        m.toque = ev; m.nota = notaDoToque(ev, AP); L.fase = 'correndo';
        if (!feito(L, 'rumo')) m.maxRumo = Math.max(m.maxRumo, 999);
      }
    }
    if (L.fase === 'correndo' && info.velocidadeSolo < 3) {
      m.parado += ctx.dt;
      if (m.parado > 1) {
        marcar(L, 'voltar', s); marcar(L, 'pousar', s);
        const crit = critUmMotor(m);
        falar(s, m.nota.naPista ? 'Pousou com um motor só! Isso é treino de piloto de linha aérea. 👏' : 'Pousou inteiro, mas fora da pista.');
        terminar(L, s, { estrelas: Math.max(1, contar(crit)), criterios: crit });
        return;
      }
    } else if (L.fase === 'correndo') m.parado = 0;
    fimDoTempo(L, s, 720, 'Com um motor, segure o rumo com o leme, volte e pouse na Ilha Azul.', critUmMotor(m));
  },
};
const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);

// ---------- Critérios ----------
function critLooping(m, info) {
  const bons = bonsAros(m);
  const sai = m.saida;
  const dr = sai ? Math.abs(difAng(sai.rumo, 90)) : null;
  const perda = sai ? 3000 - sai.altitude : null;
  void info;
  return [
    ['Passou pelos aros', bons >= 4, `${bons} de ${AROS_LOOPING.length}`],
    ['Saiu no mesmo rumo', dr !== null && dr <= 15, dr === null ? '' : `${fmt(dr)}° de diferença`],
    ['Sem perder altura', perda !== null && perda <= 400, perda === null ? '' : perda > 0 ? `perdeu ${fmt(perda)} pés` : 'nenhuma'],
  ];
}
function critTonneau(m, volta) {
  return [
    ['Volta completa', volta, volta ? '' : `${fmt(Math.abs(m.giro))}°`],
    ['Mesmo rumo (±15°)', volta && m.maxRumo <= 15, `variou ${fmt(m.maxRumo)}°`],
    ['Altitude (±150 pés)', volta && m.maxAlt <= 150, `variou ${fmt(m.maxAlt)} pés`],
  ];
}
function critShow(m) {
  const bons = bonsAros(m);
  return [
    ['Passou pelos aros', bons >= 4, `${bons} de ${AROS_SHOW.length}`],
    ['Fumaça em todos', (m.comFumaca ?? 0) >= AROS_SHOW.length, `${m.comFumaca ?? 0} de ${AROS_SHOW.length}`],
    ['Altura segura (acima de 300 pés)', m.minAltura >= 300, m.minAltura < Infinity ? `mínimo ${fmt(m.minAltura)} pés` : ''],
  ];
}
function critPousoAgua(m) {
  const n = m.nota;
  return [
    ['Dentro da raia', !!m.naRaia],
    ['Toque suave', suave(n), n ? `${n.fpm} pés/min` : ''],
    ['Alinhado com as boias', m.desvio !== undefined && Math.abs(m.desvio) <= 15, m.desvio !== undefined ? `${fmt(Math.abs(m.desvio))} m do meio` : ''],
  ];
}
function critPier(m, d) {
  return [
    ['Chegou ao píer', m.dMin <= 60],
    ['Devagar (até 10 nós)', m.maxKt <= 10.5, `máximo ${fmt(m.maxKt)} nós`],
    ['Parou na ponta', d <= 20, `${fmt(d)} m da ponta`],
  ];
}
function critLagoa(m, chegou) {
  const n = m.nota;
  return [
    ['Pousou na lagoa', chegou],
    ['Toque suave', chegou && suave(n), n ? `${n.fpm} pés/min` : ''],
    ['Parou longe da margem', chegou && (m.margem ?? 0) >= 40, m.margem !== undefined ? `${fmt(m.margem)} m da margem` : ''],
  ];
}
function critTrem(m) {
  const n = m.nota;
  return [
    ['Recolheu o trem na subida', m.recolheuEm !== null && m.recolheuEm <= 1000, m.recolheuEm !== null ? `a ${fmt(m.recolheuEm)} pés` : 'não recolheu'],
    ['Baixou o trem cedo', m.baixouA !== null && m.baixouA >= 2000, m.baixouA !== null ? `a ${V.textoDistancia(m.baixouA)} da pista` : ''],
    ['Pouso suave', !!n && n.naPista && suave(n), n ? `${n.fpm} pés/min` : ''],
  ];
}
function critViagem(m, chegou) {
  const n = m.nota;
  return [
    ['Pousou na Serra', chegou],
    ['Toque suave', chegou && suave(n), n ? `${n.fpm} pés/min` : ''],
    ['Parou com folga na pista', chegou && (m.sobra ?? 0) >= 80, m.sobra !== undefined ? `sobraram ${fmt(m.sobra)} m` : ''],
  ];
}
function critUmMotor(m) {
  const n = m.nota;
  return [
    ['Rumo mantido (±20°)', m.rumo0 !== null && m.maxRumo <= 20, m.rumo0 !== null && m.maxRumo < 999 ? `variou ${fmt(m.maxRumo)}°` : ''],
    ['Pousou na pista', !!n && n.naPista],
    ['Pouso suave', !!n && n.naPista && suave(n), n ? `${n.fpm} pés/min` : ''],
  ];
}

// ---------- Para a tela ----------
// O alvo da fita de cima: o próximo aro, o píer, a lagoa ou o aeroporto.
export function alvoDaMissao(L, av) {
  if (!L?.missao || L.fim) return null;
  const aros = L.id === 'looping' ? AROS_LOOPING : L.id === 'show' ? AROS_SHOW : null;
  if (aros && L.m.k !== undefined && L.m.k < aros.length) {
    const a = aros[L.m.k];
    return { rumo: mundo.rumoAte(av.p, a), d: Math.hypot(a.x - av.p.x, a.z - av.p.z), texto: a.nome, aro: L.m.k };
  }
  const ponto = { pier: VAGA_PIER, lagoa: LAGOA, viagem: mundo.aeroporto('serra').pista }[L.id];
  if (ponto) return { rumo: mundo.rumoAte(av.p, ponto), d: Math.hypot(ponto.x - av.p.x, ponto.z - av.p.z), texto: { pier: 'Píer', lagoa: 'Lagoa Verde', viagem: 'Serra' }[L.id] };
  return null;
}
export const arosDaMissao = (id) => (id === 'looping' ? AROS_LOOPING : id === 'show' ? AROS_SHOW : null);
