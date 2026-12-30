// O que o narrador e os personagens dizem em voz alta nos jogos em geral (só texto, sem DOM).
// scripts/voz/falas.mjs grava tudo isto em vozes/geral.voz. O que não está gravado fica só na tela.
import * as S from './salao.js';
import * as slime from './slime.js';
import * as cera from './cera.js';

// ---------- O fim da partida ----------
export const FIM = {
  vitoria: ['Parabéns! Você venceu!', 'Muito bem! A vitória é sua!', 'Uau! Você ganhou!'],
  resolvido: ['Parabéns! Você conseguiu!', 'Muito bem! Ficou perfeito!', 'Uau! Que beleza!'],
  derrota: ['O robô venceu desta vez. Vamos jogar de novo?', 'Foi por pouco! Quer tentar outra vez?'],
  quase: ['Não foi dessa vez. Tente de novo, você consegue!', 'Foi quase! Vamos tentar outra vez?'],
  empate: ['Deu empate! Vamos desempatar?'],
  concluida: ['Muito bem! Quer jogar de novo?', 'Que legal! Vamos mais uma?'],
};
export const DO_JOGO = { xadrez: { vitoria: ['Xeque-mate! Você venceu!'], derrota: ['Xeque-mate! O robô venceu desta vez.'] }, batalha: { vitoria: ['Você afundou a frota inteira! Parabéns!'] }, castelos: { vitoria: ['A coroa caiu! O castelo é seu!'], derrota: ['O robô derrubou a sua coroa. Vamos de novo?'] }, pintar: { concluida: ['Que lindo! Ficou uma obra de arte!'] } };
export const COM_VOZ_PROPRIA = new Set(['navio', 'voo', 'detetive', 'salao']);
export function falaDoFim(jogo, resultado, solo, sorte = Math.random()) {
  const l = DO_JOGO[jogo]?.[resultado] ?? FIM[solo ? { vitoria: 'resolvido', derrota: 'quase' }[resultado] ?? resultado : resultado]; return l ? l[Math.floor(sorte * l.length)] : null;
}

// ---------- Recados da tela que o narrador lê ----------
// Frase por frase: se um recado tem uma destas, ela é dita (os números ao lado ficam só na tela).
export const NARRADAS = [
  'O Peixe-Rei está puxando!', 'Uma piaba!', 'Peixe-laranja!', 'Peixe-rosa!', 'Peixe-palhaço!', 'Peixe-lua!', 'PEIXE DOURADO!', 'O PEIXE-REI!', 'Eca, uma bota velha!', 'Ih, uma lata…', 'Ele fugiu!', 'A água-viva deu choque e o peixe escapou.', 'O tubarão vem aí!', 'O tubarão roubou o peixe.', 'O Peixe-Rei escapou!', 'Isca dourada!',
  'Achou!', 'Isso!', 'Muito bem!', 'Que memória!', 'Demais!', 'Uau!', 'Duas cartas trocaram de lugar!', 'Não são iguais.',
  'Só falta uma peça!', 'Encaixou!', 'Perfeito!', 'Última carta!', 'Esqueceu de dizer "Última!": compre 2 cartas', 'As bolas acabaram.', 'Tente de novo!',
  'Caiu no seu depósito: jogue de novo!', 'O robô caiu no depósito: joga de novo', 'Você não tem jogada: o robô joga de novo', 'O robô não tem jogada: sua vez de novo', 'Hum, essa não é.', 'Não tem mais pares livres.', 'Todas as cartas abertas: terminando sozinho…', 'Só mais 1 balão!', 'Escolha quem vai correr', 'Imagem salva!',
];
export const chegandoEm = (nome) => `Chegando: ${nome}!`;

// ---------- Salão de Beleza ----------
const HOMENS = new Set(['beto', 'ze']); const PET = new Set(['nina', 'bel', 'pipo']); const ADULTAS = new Set(['zara', 'luna', 'ana']);
export const vozDoCliente = (id) => (id === 'ze' ? 'vovo' : HOMENS.has(id) ? 'homem' : id === 'ana' ? 'coruja' : PET.has(id) ? 'bicho' : ADULTAS.has(id) ? 'mulher' : 'crianca');
const frase = (t) => `${t[0].toUpperCase()}${t.slice(1)}.`;
export const pedidoDoSalao = (id, itens) => { const v = vozDoCliente(id); return [[v, 'Oi! Hoje eu quero:'], ...itens.map((it) => [v, frase(S.textoDoItem(it))])]; };
export const oiDoSalao = (id, lindo) => [[vozDoCliente(id), `Oi! Pode me deixar ${lindo} do jeito que quiser!`]];
export const REACOES = { uau: ['Uau! Amei!', 'Ficou perfeito!', ['Estou maravilhosa!', 'Estou maravilhoso!'], 'Que lindo!'], feliz: ['Gostei muito!', 'Ficou lindo!', ['Obrigada!', 'Obrigado!']], ok: ['Ficou bom!', 'Legal!'], hmm: ['Hmm… não era bem isso.', 'Não foi o que eu pedi…'] };

// ---------- Encomendas de slime e de squishy ----------
export const encomenda = (texto) => [['mascote', 'Oi! A minha encomenda é:'], ['mascote', texto]];

// Tudo o que dá para listar daqui (o resto o gerador tira das telas de Docinhos, Bichinho e Corrida).
export function falasDoGeral() {
  const l = []; const n = (t) => l.push(['narrador', t]);
  for (const o of [FIM, ...Object.values(DO_JOGO)]) Object.values(o).flat().forEach(n); NARRADAS.forEach(n);
  for (const c of S.CLIENTES) for (const g of ['linda', 'lindo']) l.push(...oiDoSalao(c.id, g));
  const ids = (x) => x.map((q) => q.id); const V = { cabeloCor: ids(S.TINTAS), mechas: ids(S.TINTAS), ombre: ids(S.TINTAS), penteado: ids(S.PENTEADOS), acessorio: ids(S.ACESSORIOS), corte: S.COMPRIMENTOS, unhaCor: ids(S.ESMALTES), unhaDesenho: ids(S.DESENHOS), unhaFormato: ids(S.FORMATOS), adesivo: ids(S.ADESIVOS), batom: ids(S.BATONS), sombra: ids(S.SOMBRAS), pinturinha: ids(S.PINTURINHAS), mascara: ids(S.MASCARAS) };
  for (const t of Object.keys(S.TIPOS_PEDIDO)) for (const v of V[t] ?? [true]) for (const id of ['beto', 'lia']) l.push(...pedidoDoSalao(id, [{ t, v }]));
  for (const t of Object.values(REACOES).flat(2)) for (const id of ['beto', 'lia']) l.push([vozDoCliente(id), t]);
  for (const m of [slime, cera]) for (let k = 1; k <= m.TOTAL_FASES; k++) l.push(...encomenda(m.textoPedido(m.fasePorNumero(k))));
  return l;
}
