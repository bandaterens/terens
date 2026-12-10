// Ajuste T04 (decisões do Wallancy): sem tempos, horas, valores ou pacotes na interface;
// Kikuchi identificado somente como "baixista"; dados comerciais fora do Git.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { construir } from '../../scripts/construir.mjs';
import { verificar } from '../../scripts/verificar.mjs';
import { copiaProjeto, midiaGerada, pastaTemporaria, RAIZ } from '../apoio.mjs';

const SEM_MIDIA = !midiaGerada() && 'mídia gerada ausente (rode npm run midia -- gerar)';
const texto = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('conteúdo versionado não tem duração de show nem lista de formatos comerciais', () => {
  const p = copiaProjeto();
  const json = JSON.stringify(p.conteudo);
  assert.ok(!/duracao|cerca de \d|\b\d+\s*h\d*\b|\bhoras?\b/i.test(json), 'sem durações em conteudo/*.json');
  assert.equal(p.conteudo.formatos, undefined, 'formatos.json saiu do site');
});

test('dados comerciais internos ficam fora do Git (*.local.json)', () => {
  const r = execFileSync('git', ['check-ignore', 'conteudo/comercial.local.json'], { cwd: RAIZ, encoding: 'utf8' });
  assert.match(r, /comercial\.local\.json/);
});

for (const modo of ['previa', 'rascunho']) {
  test(`${modo}: sem tempos, horas, valores ou pacotes; Kikuchi só como baixo`, { skip: SEM_MIDIA }, () => {
    const dir = pastaTemporaria(`t04-${modo}`);
    construir({ modo, saida: dir, silencioso: true });
    const t = texto(fs.readFileSync(path.join(dir, 'index.html'), 'utf8'));
    assert.ok(!/cerca de \d|\b\d+\s*h\s*\d{0,2}\b|\b\d+\s*horas?\b|pacote|R\$/i.test(t), 'sem duração ou valor');
    assert.ok(!/agenda de shows|cuida da agenda/i.test(t), 'sem outras variações para o Kikuchi');
    assert.match(t, /Bruno Kikuchi baixo /); // missão artística: nomes e instrumentos
    assert.ok(!/Fale com Bruno Kikuchi/.test(t), 'sem a frase de contato com o nome');
    assert.ok(!/class="formato/.test(fs.readFileSync(path.join(dir, 'index.html'), 'utf8')), 'sem cartões de formato');
    assert.deepEqual(verificar({ modo, dir }).erros, []);
  });
}

test('verificador recusa duração de show na página', { skip: SEM_MIDIA }, () => {
  const dir = pastaTemporaria('t04-sujo');
  construir({ modo: 'previa', saida: dir, silencioso: true });
  const f = path.join(dir, 'index.html');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</main>', '<p>Casamentos: cerca de 3 horas</p></main>'));
  assert.match(verificar({ modo: 'previa', dir }).erros.join('\n'), /duração/);
});
