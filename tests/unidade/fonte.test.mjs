// Verificações estáticas do código-fonte (independentes da compilação).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { RAIZ } from '../apoio.mjs';

const ler = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');
const listar = (rel) => fs.readdirSync(path.join(RAIZ, rel), { recursive: true }).map((f) => path.join(rel, f)).filter((f) => fs.statSync(path.join(RAIZ, f)).isFile());

test('JS do site sem eval, Function, innerHTML ou document.write', () => {
  for (const f of listar('src/js')) {
    const s = ler(f);
    for (const p of ['eval(', 'new Function', 'innerHTML', 'outerHTML', 'insertAdjacentHTML', 'document.write']) assert.ok(!s.includes(p), `${f}: ${p}`);
  }
});

test('sem dependências de produção', () => {
  const pkg = JSON.parse(ler('package.json'));
  assert.deepEqual(Object.keys(pkg.dependencies ?? {}), []);
  for (const v of Object.values(pkg.devDependencies)) assert.match(v, /^\d+\.\d+\.\d+$/, 'versões exatas');
  assert.ok(fs.existsSync(path.join(RAIZ, 'package-lock.json')));
});

test('toda fonte distribuída tem licença ao lado', () => {
  for (const sub of fs.readdirSync(path.join(RAIZ, 'src/fontes'))) {
    const arqs = fs.readdirSync(path.join(RAIZ, 'src/fontes', sub));
    if (arqs.some((a) => a.endsWith('.woff2'))) assert.ok(arqs.includes('OFL.txt'), `src/fontes/${sub} sem OFL.txt`);
  }
});

test('logotipos SVG sem texto, fontes, imagens embutidas ou scripts', () => {
  for (const f of listar('src/marca').filter((x) => x.endsWith('.svg'))) {
    const s = ler(f);
    assert.ok(!/<text|<image|font-family|@font-face|<script|\son\w+=|href=/i.test(s), f);
    assert.match(s, /<path /);
  }
});

test('.gitignore protege originais, saídas, ambientes e materiais privados', () => {
  const g = ler('.gitignore');
  for (const p of ['/saida/', '/midia/gerado/', '*.zip', '/.venv/', '/node_modules/', 'INVENTARIO*.md', '/relatorios/', '.env']) assert.ok(g.includes(p), p);
});

test('nenhum comentário de terceiro no repositório', () => {
  assert.deepEqual(JSON.parse(ler('conteudo/recados.json')).lista, []);
});
