// O que cada personagem do Detetive diz em voz alta. Só texto (sem DOM): a tela toca e
// scripts/voz/falas.mjs usa as mesmas funções para saber o que gravar.
import * as dt from './detetive.js';

// A voz de cada testemunha.
export const VOZ_DO_LUGAR = { mercado: 'mulher', museu: 'homem', aeroporto: 'mulher', porto: 'homem', biblioteca: 'mulher', hotel: 'homem', praca: 'vovo', sorveteria: 'mulher', estacao: 'homem' };
const oA = (s) => (s.pronome === 'ela' ? 'a' : 'o');
const AO = new Set(['rio', 'cairo', 'rec']);
export const prepCidade = (c) => (c.nome.startsWith('Cidade') ? 'à' : AO.has(c.id) ? 'ao' : 'a');
export const CHEFE = ['Detetive, só você pode pegar esse trapalhão!', 'Detetive, o Bando da Bagunça atacou de novo!', 'Detetive, preciso da sua lupa neste caso!'];

// Na fala, o “Ele/Ela” do começo da frase some (“Disse que ia…”): soa natural e uma gravação serve para os dois.
export const semEle = (t) => t.replace(/(^|[.!?…:]\s+)El[ea] (\p{L})/gu, (_, a, b) => a + b.toUpperCase());

// Cada cena da novelinha: lista de [quem fala, o quê].
export const CENAS = {
  plantao: (tesouro) => [['reporter', 'Atenção, plantão urgente!'], ['reporter', `Sumiu ${tesouro}!`], ['reporter', 'Um trapalhão disfarçado fugiu correndo!']],
  chefe: (k) => [['coruja', CHEFE[k]], ['crianca', 'Pode deixar, chefe!']],
  chegada: (c) => [['homem', `Bem-vinda ${prepCidade(c)} ${c.nome}!`]],
  capanga: (k) => [['narrador', k.texto], ['narrador', 'Isso é coisa do Bando: você está na pista certa!']],
  correndo: (o) => [['crianca', 'Olha lá! O trapalhão!'], ['narrador', `O vulto passou correndo e deixou ${o.id === 'pegada' ? '' : 'cair '}${o.nome}.`]],
  suspense: () => [['narrador', 'Psiu… o trapalhão está escondido em algum lugar desta cidade!']],
  perseguicao: () => [['crianca', 'Achei o esconderijo!'], ['crianca', 'Pare aí, trapalhão!']],
  preso: (s) => [['crianca', `Peguei! Era ${oA(s)} ${s.nome}!`]],
  escapou: (s, motivo) => [['narrador', motivo === 'semMandado' ? 'Sem mandado não dá para prender…' : 'O mandado era para outro trapalhão!'], ['narrador', `${oA(s).toUpperCase()} ${s.nome} tirou o disfarce e escapou rindo!`]],
  jornal: (venceu) => [['reporter', venceu ? 'Saiu no jornal! O tesouro voltou para casa!' : 'Saiu no jornal… mas a aventura continua!']],
  decolagem: () => [['homem', 'Apertem os cintos, vamos decolar!']],
  errada: () => [['crianca', 'Hum… acho que errei o caminho!'], ['narrador', 'Volte e leia as pistas de novo!']],
  chamada: (pressa) => [['coruja', pressa ? 'Corra, detetive! O tempo está acabando!' : 'Detetive, já passou da metade do prazo! Continue firme na pista!']],
  noite: () => [['narrador', 'Já é madrugada: soninho no hotel…'], ['narrador', 'Cocoricó! Bom dia, detetive!']],
  bilhete: () => [['vilao', 'Você nunca vai me pegar!'], ['narrador', 'É um bilhete do trapalhão!']],
  mandado: (s) => [['juiza', `Está assinado o mandado de prisão para ${oA(s)} ${s.nome}!`], ['narrador', 'Agora é achar o esconderijo.']],
  cerimonia: (m) => [['coruja', 'Parabéns, detetive! Você resolveu o caso!'], ['coruja', `Aqui está a sua ${m.nome}!`]],
  promocao: (p) => [['coruja', `Promoção! Agora você é ${p.nome}!`]],
};

const LADOS = ['mulher', 'homem']; const PRON = ['ele', 'ela'];
// Tudo que não depende da cidade.
export function falasGerais() {
  const l = []; const C = CENAS;
  for (const k of [0, 1, 2]) l.push(...C.chefe(k)); l.push(['reporter', 'Atenção, plantão urgente!'], ['reporter', 'Um trapalhão disfarçado fugiu correndo!']);
  for (const k of dt.CAPANGAS) l.push(...C.capanga(k)); for (const o of dt.OBJETOS) l.push(...C.correndo(o));
  l.push(...C.suspense(), ...C.perseguicao(), ...C.jornal(true), ...C.jornal(false), ...C.decolagem(), ...C.errada(), ...C.chamada(true), ...C.chamada(false), ...C.noite(), ...C.bilhete());
  for (const s of dt.SUSPEITOS) l.push(...C.preso(s), ...C.escapou(s, 'semMandado'), ...C.escapou(s, ''), ...C.mandado(s));
  for (const m of Object.values(dt.MEDALHAS)) l.push(...C.cerimonia(m)); for (const p of dt.POSTOS) l.push(...C.promocao(p));
  const f = dt.FRASES_DA_CONVERSA; for (const t of [...f.detetive, ...dt.PERGUNTAS.map((p) => p.texto)]) l.push(['crianca', t]);
  for (const [id, ts] of Object.entries(f.saudacoes)) for (const t of ts) l.push([VOZ_DO_LUGAR[id], t]);
  const tracos = Object.values(dt.VALORES).flat().flatMap((v) => [v.direta, v.indireta]);
  for (const t of [...f.testemunha, ...tracos]) for (const v of LADOS) for (const p of PRON) l.push([v, semEle(dt.comPronome(t, p))]);
  return l;
}
// As pistas que levam a uma cidade, a placa de chegada e o tesouro dela: um arquivo por cidade.
export function falasDaCidade(c) {
  const l = [...CENAS.chegada(c), ['reporter', `Sumiu ${c.tesouro}!`]];
  for (const t of [...c.diretas, ...c.indiretas]) for (const v of LADOS) for (const p of PRON) l.push([v, semEle(dt.comPronome(t, p))]);
  return l;
}
export const pacoteDaCidade = (modo, id) => `detetive/${modo}-${id}`;
