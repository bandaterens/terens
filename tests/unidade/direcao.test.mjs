// T03/T04: direção visual. A+C aprovada (ajuste T04). O seletor só existe no rascunho e só com mais de um estudo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { construir } from '../../scripts/construir.mjs';
import { verificar } from '../../scripts/verificar.mjs';
import { validarProjeto, itensComStatus } from '../../scripts/lib/conteudo.mjs';
import { copiaProjeto, midiaGerada, pastaTemporaria } from '../apoio.mjs';

const SEM_MIDIA = !midiaGerada() && 'mídia gerada ausente (rode npm run midia -- gerar)';

function aprovarTudo(p, escolhida) {
  for (const dados of Object.values(p.conteudo)) {
    dados.revisao = { aprovado_por: 'TESTE', em: '2026-12-10' };
    for (const { item } of itensComStatus(dados)) if (item.status === 'pendente') item.status = 'fora';
  }
  p.conteudo.site.endereco.status = 'fora';
  Object.assign(p.conteudo.site.direcao, { status: 'aprovado', escolhida });
  for (const l of p.acervoLinhas) if (l.status === 'pendente') Object.assign(l, { status: 'aprovado', autorizacao: 'concedida', credito_publico: 'Crédito de Teste' });
  return p;
}

test('validação de direção: estudo sem CSS, escolhida fora da lista, aprovada sem escolha', () => {
  const p = copiaProjeto();
  Object.assign(p.conteudo.site.direcao, { estudos: ['ac', 'zz'], escolhida: 'b', status: 'aprovado' });
  const e = validarProjeto(p).join('\n');
  assert.match(e, /falta src\/css\/direcoes\/zz\.css/);
  assert.match(e, /escolhida "b" não está em estudos/);
  const q = copiaProjeto();
  Object.assign(q.conteudo.site.direcao, { status: 'aprovado', escolhida: null });
  assert.match(validarProjeto(q).join('\n'), /aprovada sem "escolhida"/);
});

for (const escolhida of ['ac']) {
  test(`publicação com a direção "${escolhida}": sem seletor, sem pasta de estudo, só o CSS escolhido`, { skip: SEM_MIDIA }, () => {
    const p = aprovarTudo(copiaProjeto(), escolhida);
    const outra = 'a'; // estudo descartado no ajuste T04
    const dir = pastaTemporaria(`pub-${escolhida}`);
    construir({ modo: 'publicacao', projeto: p, saida: dir, silencioso: true });
    const h = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
    assert.match(h, new RegExp(`<html lang="pt-BR" data-direcao="${escolhida}">`));
    assert.ok(!/seletor-direcao|data-seletor-direcao/.test(h), 'sem seletor no HTML');
    assert.ok(!fs.existsSync(path.join(dir, 'rascunho')), 'sem a pasta de ferramentas de estudo');
    assert.deepEqual(fs.readdirSync(path.join(dir, 'css')).sort(), ['direcao-' + escolhida + '.css', 'site.css']);
    assert.ok(!h.includes(`direcao-${outra}.css`), 'sem link para a outra direção');
    const tudo = fs.readdirSync(dir, { recursive: true }).filter((n) => fs.statSync(path.join(dir, n)).isFile())
      .map((n) => fs.readFileSync(path.join(dir, n))).filter((b) => !b.subarray(0, 4).equals(Buffer.from('RIFF'))).map(String).join('\n');
    assert.ok(!tudo.includes(`[data-direcao="${outra}"]`), 'nenhuma regra da outra direção em nenhum arquivo');
    assert.deepEqual(verificar({ modo: 'publicacao', dir, projeto: p }).erros, []);
  });
}

test('conteúdo real: A+C aprovada; prévia aplica a direção sem seletor', { skip: SEM_MIDIA }, () => {
  const dir = pastaTemporaria('previa-ac');
  construir({ modo: 'previa', saida: dir, silencioso: true });
  const h = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  assert.match(h, /<html lang="pt-BR" data-direcao="ac">/);
  assert.ok(!/seletor-direcao/.test(h));
  assert.deepEqual(fs.readdirSync(path.join(dir, 'css')).sort(), ['direcao-ac.css', 'site.css']);
  assert.ok(!fs.existsSync(path.join(dir, 'rascunho')));
});

test('sem escolha aprovada: prévia não leva direção nem seletor; publicação é recusada', { skip: SEM_MIDIA }, () => {
  const q = copiaProjeto();
  Object.assign(q.conteudo.site.direcao, { status: 'pendente', escolhida: null });
  const dir = pastaTemporaria('previa-dir');
  construir({ modo: 'previa', projeto: q, saida: dir, silencioso: true });
  const h = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  assert.ok(!/data-direcao|seletor-direcao/.test(h));
  assert.deepEqual(fs.readdirSync(path.join(dir, 'css')), ['site.css']);
  const p = aprovarTudo(copiaProjeto(), 'ac');
  Object.assign(p.conteudo.site.direcao, { status: 'pendente', escolhida: null });
  assert.throws(() => construir({ modo: 'publicacao', projeto: p, saida: pastaTemporaria('pub-sem'), silencioso: true }), /site\.json direcao: conteúdo pendente/);
});

test('verificador acusa seletor, pasta de estudo e CSS de direção não escolhida fora do rascunho', { skip: SEM_MIDIA }, () => {
  const p = aprovarTudo(copiaProjeto(), 'ac');
  const dir = pastaTemporaria('pub-sujo');
  construir({ modo: 'publicacao', projeto: p, saida: dir, silencioso: true });
  fs.writeFileSync(path.join(dir, 'css', 'direcao-a.css'), '');
  fs.mkdirSync(path.join(dir, 'rascunho'));
  const f = path.join(dir, 'index.html');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</body>', '<form data-seletor-direcao></form></body>'));
  const e = verificar({ modo: 'publicacao', dir, projeto: p }).erros.join('\n');
  assert.match(e, /seletor de direção fora do rascunho/);
  assert.match(e, /pasta rascunho\//);
  assert.match(e, /CSS de direção inesperado/);
});
