// Lista tudo o que os jogos falam, frase por frase, no mesmo texto que voz.js procura. Uso:
//   node scripts/voz/falas.mjs navio|serra|voo|geral|detetive|detetive/brasil-rio… > falas.json      ([{ v: voz, t: chave, l: como ler }])
import fs from 'node:fs';
import { frasesDe, paraFalar, VOZ_DE } from '../../jogos/src/voz.js';
import * as N from '../../jogos/src/navio.js';
import * as M from '../../jogos/src/navio-mundo.js';
import * as SR from '../../jogos/src/serra.js';
import * as PC from '../../jogos/src/pesca.js';
import * as E from '../../jogos/src/voo-escola.js';
import * as V from '../../jogos/src/voo.js';
import * as W from '../../jogos/src/voo-mundo.js';
import * as P from '../../jogos/src/voo-avioes.js';
import * as G from '../../jogos/src/falas.js';
import * as DV from '../../jogos/src/detetive-voz.js';
import * as DT from '../../jogos/src/detetive.js';
import * as DO from '../../jogos/src/docinhos.js';

const U = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const D = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa']; const C = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
export function extenso(n, fem = false) {
  const p = []; let r = n; if (r >= 1000) { const m = Math.floor(r / 1000); p.push(m === 1 ? 'mil' : `${extenso(m, fem)} mil`); r %= 1000; if (!r) return p[0]; }
  if (r === 100) p.push('cem'); else { if (r > 100) { p.push(fem ? C[Math.floor(r / 100)].replace(/os$/, 'as') : C[Math.floor(r / 100)]); r %= 100; } if (r >= 20) { p.push(D[Math.floor(r / 10)]); r %= 10; } if (r || !p.length) p.push(fem && r === 1 ? 'uma' : fem && r === 2 ? 'duas' : U[r]); } return p.join(' e ');
}
// Como a voz deve ler: números por extenso, com "duas caixas" e "dois nós".
export const leitura = (t) => t.replace(/(\d+)(?:,(\d+))?(\s*%)?(\s+[\p{L}]+)?/gu, (_, a, b, pc, w) => `${extenso(Number(a), /^\s+(caixas|moedas|lições|luzes|bolas|voltas|vezes|metas|estrelas|pistas|horas|pitadas|camadas|miçangas|cartas|batidas|cores|flores|bolinhas)/.test(w ?? ''))}${b ? ` vírgula ${extenso(Number(b))}` : ''}${pc ? ' por cento' : ''}${w ?? ''}`);

const todas = new Map(); const por = (texto, papel) => { for (const f of frasesDe(texto, papel)) if (!todas.has(f.chave)) todas.set(f.chave, { v: VOZ_DE[papel], t: f.chave, l: leitura(f.texto) }); };

export function navio() {
  const F = N.FALAS;
  for (const p of M.PORTOS) { por(F.contratos(p.id), 'radio'); por(F.bemVindo(p.id), 'radio'); por(F.pronto(p.id), 'radio'); por(F.chegando(p.id), 'radio'); por(F.seuNavio(p.id, true), 'bordo'); }
  for (const e of N.EMPRESAS) for (let q = 1; q <= 40; q++) if (q >= 3) por(F.fechado(q, e.id), 'radio');
  for (let m = 5; m <= 140; m++) { por(F.entregue(m, true), 'radio'); por(F.entregue(m, false), 'radio'); }
  for (const k of ['rebocador', 'encostar']) por(F[k], 'radio'); for (const k of ['encostou', 'raso', 'boa', 'devagar', 'missao']) por(F[k], 'bordo'); for (const k of ['naMao', 'perfeito', 'bom', 'quase', 'resto']) por(F[k], 'radio');
  for (const [k, t] of Object.entries(PC.FALAS)) por(t, ['contratos', 'real', 'bairdi', 'neve', 'azul', 'dourado', 'venceu', 'quase'].includes(k) ? 'radio' : 'bordo');
  for (const t of Object.values(PC.FALAS_RIVAL)) por(t, 'mulher');
}
export function serra() { for (const l of Object.values(SR.FALAS)) for (const t of l) por(t, 'radio'); }
export function voo(aviso = false) {
  const tira = (s) => s.replace(/\\'/g, "'").replace(/\\n/g, ' ');
  for (const f of ['voo-escola', 'voo-missoes']) {
    const src = fs.readFileSync(new URL(`../../jogos/src/${f}.js`, import.meta.url), 'utf8').split('\n');
    for (const l of src) {
      if (!/falar\(|marcar\(|fala:|torre:|FALA|dica/.test(l)) continue;
      const papel = /torre:/.test(l) ? 'radio' : 'instrutor';
      for (const m of l.matchAll(/'((?:[^'\\]|\\.)*)'|`([^`]*)`/g)) { const t = tira(m[1] ?? m[2]); if (!/[.!?…]$/.test(paraFalar(t.replace(/\$\{[^}]*\}/g, 'x'))) || !/ /.test(t)) continue; if (t.includes('${')) { if (aviso) console.error(f, papel, t); for (const parte of t.split(/(?<=[.!?…])\s+/)) if (!parte.includes('${')) por(parte, papel); } else por(t, papel); }
    }
  }
  // as falas com partes que mudam: todas as combinações
  for (const q of E.PERGUNTAS) for (const t of ['Onde fica %?', 'Acertou! E %?', 'Procure %!']) por(t.replace('%', E.comArtigo(q)), 'instrutor');
  for (const id of [...Object.keys(E.NOMES_CABINE), '?']) por(`Você achou ${E.comArtigo(id)}.`, 'instrutor'); por('Ops, você tocou em outro lugar.', 'instrutor');
  for (const t of ['suave', 'firme', 'duro']) por(`Pousou! Toque ${t}.`, 'instrutor');
  const src = fs.readFileSync(new URL('../../jogos/src/voo-avioes.js', import.meta.url), 'utf8');
  const lembretes = [...src.slice(src.indexOf('const lembrete')).split('}[ps.id]')[0].matchAll(/'([^']+\.)'/g)].map((m) => m[1]);
  const flaps = [...new Set(Object.values(V.TIPOS).flatMap((t) => t.flapsGraus ?? []))].filter(Boolean); const T = (t) => por(t, 'radio');
  for (const id of Object.keys(V.TIPOS)) {
    const S = V.TIPOS[id]; const n = S.nome;
    for (const ap of W.AEROPORTOS) {
      T(`${n}, ${ap.radio}: livre pouso na raia 06, entre as boias.`); T(`${n}, bem-vindo ${ap.chegada}!`);
      for (const c of W.cabeceiras(ap)) { T(`${n}, ${ap.radio}: livre pouso pista ${c.nome}.`); T(`${n}, livre pouso pista ${c.nome}.`); T(`${n}, livre decolagem pista ${c.nome}.`); }
    }
    for (const x of ['à Lagoa Verde', 'ao mar']) T(`${n}, bem-vindo ${x}!`);
    T(`${n}, livre decolagem na raia 06, entre as boias.`); T(`${n}, livre pouso na raia 06.`);
    for (const x of ['toque e arremetida', 'bom voo!', 'você está saindo do Arquipélago Azul.', 'combustível baixo!', 'três verdes!', 'vazamento de combustível!', 'o motor parou!', 'o motor esquerdo parou!', 'o motor direito parou!', 'o trem de pouso travou e não baixa!', ...flaps.map((g) => `seus flaps travaram em ${g}°.`), ...lembretes]) T(`${n}, ${x}${/[.!?]$/.test(x) ? '' : '.'}`);
    for (const c of ['suave', 'firme', 'duro']) for (const o of [' fora da pista', ' na água', ', um pouco fora da raia']) T(`${n}, pouso ${c}${o}!`);
    T(`Calma: baixe o nariz, segure a velocidade de planeio (uns ${S.nos.aprox + 2} nós) e aponte para a pista mais perto.`);
  }
  for (const c of ['suave', 'firme', 'duro']) for (const o of [' e bem entre as boias', ', um pouco fora da raia', ' na água', ' e bem no centro da pista', ', um pouco fora do centro']) T(`Pouso ${c}${o}.`);
  for (const t of ['Parabéns!', 'Da próxima vez, mire na pista.', 'Bom voo!', 'Suba e aproveite a vista.', 'Abra o mapa para escolher onde pousar.', 'Dê meia-volta!', 'Pouse no lugar com água mais perto.', 'Pouse no aeroporto mais perto.', 'Potência toda e manche um pouco puxado!', 'Hidroavião só pousa na água!', 'Na subida, cuidado com as montanhas!', 'Depois de subir, recolha o trem.', 'Siga as luzes do PAPI!', 'Pista de terra: toque devagar!', 'Confira o trem embaixo!', 'Toque devagar, com o nariz um pouco para cima.', 'Vento de montanha: segure firme!', 'Trem embaixo?', 'Pode pousar em qualquer pista!', `O ponteiro vai cair rápido: você tem uns ${P.MINUTOS_VAZAMENTO} minutos.`, 'Vá direto para a pista mais perto e pouse.', 'Com os flaps presos, o pouso fica mais rápido: chegue uns 10 nós mais rápido e use a pista toda.', 'Voe pela atitude: nariz um pouco acima do horizonte, a potência de sempre e olho no variômetro e na altitude.', 'O trem baixou e travou.', 'Pode pousar.', 'Ele vai puxar para o lado esquerdo: pise no LEME DIREITO, potência toda no outro e volte para pousar.', 'Ele vai puxar para o lado direito: pise no LEME ESQUERDO, potência toda no outro e volte para pousar.', `Use a manivela de emergência: segure o botão MANIVELA por ${V.TEMPO_MANIVELA} segundos até as três luzes ficarem verdes.`]) T(t);
}
// As frases escritas entre aspas nas linhas do arquivo que passam no filtro.
function aspas(arquivo, filtro, papel) {
  for (const l of fs.readFileSync(new URL(`../../jogos/src/${arquivo}.js`, import.meta.url), 'utf8').split('\n')) {
    if (!filtro.test(l)) continue;
    for (const m of l.matchAll(/'((?:[^'\\]|\\.)*)'/g)) { const t = m[1].replace(/\\'/g, "'"); if (/^[+A-ZÀ-Ú]/.test(t) && /[.!?…]$/.test(paraFalar(t))) por(t, papel); }
  }
}
export function geral() {
  for (const [q, t] of G.falasDoGeral()) por(t, q);
  aspas('telas/docinhos', /falar\(|ELOGIOS =/, 'mascote'); for (const b of [...DO.BONUS, ...Object.values(DO.NOVIDADES)]) por(b.texto, 'mascote');
  for (let k = 1; k <= DO.TOTAL_FASES; k++) por(DO.fase(k).chefe ? `Fase chefe ${k}!` : `Fase ${k}!`, 'mascote');
  aspas('telas/bichinho', /falar\(|FRASES =|^  '?[\w-]+'?: '|patinho:|ursinho:/, 'bicho'); aspas('telas/bichinho-brincar', /api\.falar\(/, 'bicho'); aspas('bichinho', /erro:|^  (fome|limpeza|alegria|energia): '/, 'bicho');
  const corrida = fs.readFileSync(new URL('../../jogos/src/telas/corrida.js', import.meta.url), 'utf8'); for (const m of corrida.split('const CENARIOS')[1].split('];')[0].matchAll(/nome: '([^']+)'/g)) por(G.chegandoEm(m[1]), 'narrador');
}
export function detetive() { for (const [q, t] of DV.falasGerais()) por(t, q); }
export const cidades = () => Object.entries(DT.CIDADES).flatMap(([modo, l]) => l.map((c) => DV.pacoteDaCidade(modo, c.id)));
export function lista(qual, avisos) {
  todas.clear(); const [pasta, resto] = qual.split('/');
  if (resto) { const [modo] = resto.split('-'); const c = DT.CIDADES[modo].find((x) => DV.pacoteDaCidade(modo, x.id) === qual); for (const [q, t] of DV.falasDaCidade(c)) por(t, q); } else ({ navio, serra, voo, geral, detetive })[pasta](avisos);
  // risadinhas e suspiros sozinhos saem estranhos na voz: ficam só na tela
  return [...todas.values()].filter((f) => !/^(hum+|hmm+|hihi|sh+|fu+|psiu|ih|ops|bip bop|lá-lá-lá)[\s.!…]*$/i.test(f.l));
}
if (process.argv[1]?.endsWith('falas.mjs')) console.log(JSON.stringify(process.argv[2] === 'cidades' ? cidades() : lista(process.argv[2], process.argv[3] === 'avisos')));
