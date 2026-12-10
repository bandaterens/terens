import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { construir } from '../../scripts/construir.mjs';
import { verificar } from '../../scripts/verificar.mjs';
import { validarProjeto, itensComStatus } from '../../scripts/lib/conteudo.mjs';
import { copiaProjeto, midiaGerada, pastaTemporaria, RAIZ } from '../apoio.mjs';

const SEM_MIDIA = !midiaGerada() && 'mídia não gerada (npm run midia -- gerar)';

test('o conteúdo real é válido', () => {
  assert.deepEqual(validarProjeto(copiaProjeto()), []);
});

test('validação acusa status inválido, mídia inexistente e imagem sem alt', () => {
  const p = copiaProjeto();
  p.conteudo.lugares.lista[0].status = 'talvez';
  p.conteudo.galeria.fotos[0].midia = 'nao-existe';
  delete p.conteudo.banda.foto.alt;
  const erros = validarProjeto(p).join('\n');
  assert.match(erros, /status "talvez" inválido/);
  assert.match(erros, /mídia "nao-existe" não existe/);
  assert.match(erros, /imagem sem texto alternativo/);
});

test('acervo: autorização concedida exige crédito público', () => {
  const p = copiaProjeto();
  p.acervo.get('seu-bento-2026').autorizacao = 'concedida';
  assert.match(validarProjeto(p).join('\n'), /seu-bento-2026: autorização concedida sem crédito público/);
});

test('prévia omite pendentes e mídias sem autorização, sem falhar', { skip: SEM_MIDIA }, () => {
  const dir = pastaTemporaria('previa');
  const r = construir({ modo: 'previa', saida: dir, silencioso: true });
  const h = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  assert.ok(r.omitidos.some((o) => o.onde === 'banda.foto' && /autorização pendente/.test(o.motivo)), 'foto da banda omitida por falta de autorização');
  assert.ok(r.omitidos.some((o) => o.onde === 'lugares.lista[espaco-goma]'));
  assert.ok(!h.includes('Espaço Goma'), 'lugar não confirmado omitido');
  assert.ok(!h.includes('leva os nossos trens'), 'texto pendente omitido');
  assert.ok(!h.includes('banda-seu-bento-2026'));
  assert.ok(!fs.existsSync(path.join(dir, 'img')), 'nenhuma imagem sem autorização copiada');
  assert.deepEqual(verificar({ modo: 'previa', dir }).erros, []);
});

test('publicação é recusada com o conteúdo atual e não deixa saída parcial', () => {
  const dir = pastaTemporaria('pub');
  fs.writeFileSync(path.join(dir, 'lixo.txt'), 'x');
  assert.throws(() => construir({ modo: 'publicacao', saida: dir, silencioso: true }), (e) => {
    const b = e.bloqueios.join('\n');
    assert.match(b, /sem revisão humana registrada/);
    assert.match(b, /lugares\.json lista\[picoos\]: conteúdo pendente/);
    assert.match(b, /origem-do-nome\.json complemento: conteúdo pendente/);
    assert.match(b, /banda\.foto: mídia banda-seu-bento-2026: .*autorização pendente/);
    assert.match(b, /site\.marca\.principal: mídia logo-grafite/);
    return true;
  });
  assert.ok(!fs.existsSync(dir), 'pasta de publicação removida');
});

test('publicação passa quando tudo está revisado, decidido e autorizado (simulação em memória)', { skip: SEM_MIDIA }, () => {
  const p = copiaProjeto();
  for (const dados of Object.values(p.conteudo)) {
    dados.revisao = { aprovado_por: 'TESTE', em: '2026-12-10' };
    for (const { item } of itensComStatus(dados)) if (item.status === 'pendente') item.status = 'fora';
  }
  p.conteudo.site.endereco.status = 'fora';
  for (const l of p.acervoLinhas) if (l.status === 'pendente') Object.assign(l, { status: 'aprovado', autorizacao: 'concedida', credito_publico: 'Crédito de Teste' });
  const dir = pastaTemporaria('pub-ok');
  construir({ modo: 'publicacao', projeto: p, saida: dir, silencioso: true });
  const h = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  assert.ok(h.includes('Fotos: Crédito de Teste.'), 'créditos aparecem no rodapé');
  assert.ok(!/noindex/.test(h));
  assert.deepEqual(verificar({ modo: 'publicacao', dir, projeto: p }).erros, []);
});

test('rascunho inclui pendentes marcados, mas nunca itens "fora"', { skip: SEM_MIDIA }, () => {
  const p = copiaProjeto();
  p.conteudo.lugares.lista.find((l) => l.id === 'central-bar').status = 'fora';
  const dir = pastaTemporaria('rasc');
  const r = construir({ modo: 'rascunho', projeto: p, saida: dir, silencioso: true });
  const h = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  assert.ok(r.pendentesUsados.length > 0);
  assert.ok(h.includes('class="pendente"'));
  assert.ok(h.includes('faixa-rascunho'));
  assert.ok(!h.includes('>Central Bar<'));
});

test('telefone nunca entra nos dados estruturados nem aparece na página', { skip: SEM_MIDIA }, () => {
  for (const modo of ['previa', 'rascunho']) {
    const dir = pastaTemporaria(`ld-${modo}`);
    construir({ modo, saida: dir, silencioso: true });
    const h = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
    const ld = JSON.parse(h.match(/application\/ld\+json">(.*?)<\/script>/s)[1]);
    assert.equal(ld.telephone, undefined);
    assert.ok(!/9857.?9312/.test(h.replaceAll('https://wa.me/5535998579312', '').replaceAll('data-whatsapp="5535998579312"', '')), `${modo}: número só no link e no atributo do formulário`);
  }
});

test('derivado desatualizado (original mudou) interrompe a compilação', { skip: SEM_MIDIA }, () => {
  const p = copiaProjeto();
  p.acervo.get('f07').sha256 = '0'.repeat(64);
  Object.assign(p.acervo.get('f07'), { status: 'aprovado', autorizacao: 'concedida', credito_publico: 'X' });
  assert.throws(() => construir({ modo: 'previa', projeto: p, saida: pastaTemporaria('sha'), silencioso: true }), /desatualizado/);
});
