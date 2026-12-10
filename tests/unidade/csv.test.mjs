import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { analisarCsv, detectarDelimitador } from '../../scripts/lib/csv.mjs';
import { RAIZ } from '../apoio.mjs';

test('lê o dialeto real: BOM, ";" e cabeçalho', () => {
  const l = analisarCsv('﻿numero;arquivo\n01;a.jpg\n02;b.jpg\n');
  assert.deepEqual(l, [{ numero: '01', arquivo: 'a.jpg' }, { numero: '02', arquivo: 'b.jpg' }]);
});

test('aspas com delimitador, aspas duplicadas, quebra de linha interna e CRLF', () => {
  const l = analisarCsv('id;obs\r\n1;"a; b"\r\n2;"diz ""oi"""\r\n3;"linha 1\nlinha 2"\r\n');
  assert.equal(l[0].obs, 'a; b');
  assert.equal(l[1].obs, 'diz "oi"');
  assert.equal(l[2].obs, 'linha 1\nlinha 2');
});

test('detecta vírgula e tab', () => {
  assert.equal(detectarDelimitador('a,b,c\n1,2,3'), ',');
  assert.equal(detectarDelimitador('a\tb\n1\t2'), '\t');
});

test('recusa linha com número errado de campos e aspas abertas', () => {
  assert.throws(() => analisarCsv('a;b\n1;2;3\n'), /linha 2/);
  assert.throws(() => analisarCsv('a;b\n1;"x\n'), /aspas/);
});

const mapaReal = path.join(RAIZ, '..', 'referencias', 'extraido', 'prototipo-v1', 'terens-prototipo-v1', 'recursos', 'mapa-das-fotos.csv');
test('lê o mapa-das-fotos.csv real do protótipo (43 linhas)', { skip: !fs.existsSync(mapaReal) && 'referências não disponíveis' }, () => {
  const l = analisarCsv(fs.readFileSync(mapaReal, 'utf8'));
  assert.equal(l.length, 43);
  assert.equal(l[0].numero, '01');
  assert.ok('arquivo_original' in l[0], 'cabeçalho sem BOM residual');
  assert.match(l[6].uso_no_prototipo, /abertura/); // campo entre aspas com ";" interno
});
