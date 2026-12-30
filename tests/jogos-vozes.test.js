import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lista, cidades } from '../scripts/voz/falas.mjs';
import { falaDoFim, FIM } from '../jogos/src/falas.js';
import { semEle } from '../jogos/src/detetive-voz.js';

const ler = (q) => { const b = readFileSync(new URL(`../jogos/vozes/${q}.voz`, import.meta.url)); const n = b.readUInt32LE(0); return { l: JSON.parse(b.subarray(4, 4 + n)), sons: b.length - 4 - n }; };

for (const q of ['geral', 'detetive']) test(`vozes: tudo o que ${q} fala está gravado`, () => {
  const { l, sons } = ler(q);
  assert.deepEqual(lista(q).filter((f) => !l[f.t]).map((f) => f.t), [], 'grave de novo com scripts/voz');
  for (const [i, n] of Object.values(l)) assert.ok(n > 500 && i + n <= sons);
});

test('vozes: as pistas de cada cidade do Detetive estão gravadas', () => {
  for (const q of cidades()) { const { l } = ler(q); assert.deepEqual(lista(q).filter((f) => !l[f.t]).map((f) => f.t), [], q); }
});

test('vozes: o fim da partida e o “Ele/Ela” do começo da frase', () => {
  assert.ok(FIM.resolvido.includes(falaDoFim('sudoku', 'vitoria', true, 0.5)));
  assert.ok(FIM.quase.includes(falaDoFim('forca', 'derrota', true, 0)));
  assert.equal(falaDoFim('xadrez', 'vitoria', false, 0), 'Xeque-mate! Você venceu!');
  assert.equal(semEle('Vi sim! Ela passou por aqui.'), 'Vi sim! Passou por aqui.');
  assert.equal(semEle('É ele! Achei!'), 'É ele! Achei!');
});
