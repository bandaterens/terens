// T04 final: verificações específicas pedidas na missão.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { construir } from '../../scripts/construir.mjs';
import { montarMensagem } from '../../src/js/contato.mjs';
import { midiaGerada, pastaTemporaria, RAIZ } from '../apoio.mjs';

const SEM_MIDIA = !midiaGerada() && 'mídia gerada ausente (rode npm run midia -- gerar)';
const git = (...a) => execFileSync('git', a, { cwd: RAIZ, encoding: 'utf8' });
const pagina = (modo) => {
  const dir = pastaTemporaria(`t04f-${modo}`);
  construir({ modo, saida: dir, silencioso: true });
  return fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
};

for (const modo of ['previa', 'rascunho']) {
  test(`${modo}: sem linha do tempo, filtros, legendas, Tipo de evento nem telefone visível`, { skip: SEM_MIDIA }, () => {
    const h = pagina(modo);
    const t = h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    assert.ok(!/class="linha|De 2018 pra cá|sem baixo e sem bateria|Central Bar\.|casamento na Cervejaria/.test(h), 'sem linha do tempo');
    assert.ok(!/data-filtro|class="filtros?|Palcos e festas|Preto e branco/.test(h), 'sem filtros');
    assert.ok(!/galeria__legenda/.test(h), 'sem legendas classificatórias');
    assert.ok(!/A formação de hoje/.test(h), 'sem a legenda da foto da banda');
    assert.ok(!/Tipo de evento|name="tipo"/.test(h), 'sem o campo Tipo de evento');
    assert.deepEqual([...h.matchAll(/<input name="(\w+)"|<textarea name="(\w+)"/g)].map((m) => m[1] ?? m[2]), ['nome', 'data', 'cidade', 'detalhes']);
    assert.ok(!/99857|Fale com Bruno/.test(t), 'número e frase do Kikuchi fora do texto visível');
    assert.ok(!/Praças, festivais, casamentos/.test(t), 'sem a frase de atuação');
    assert.ok(!/só depois que você escolhe tocar|modo de privacidade aprimorada/.test(t), 'sem explicação técnica do player');
    assert.ok(!/autoplay/.test(h), 'sem reprodução automática');
    const lugares = [...h.matchAll(/<li class="percurso__parada" data-id="[^"]+">([^<]+)/g)].map((m) => m[1]);
    assert.equal(lugares[0], 'Sideral', 'Sideral em primeiro lugar');
    assert.equal(lugares.at(-1), 'AfroBraz', 'AfroBraz por último');
    if (modo === 'previa') assert.ok(!/class="pendente"|faixa-rascunho|facebook\.com/.test(h), 'prévia sem marcas de pendência nem itens "fora"');
    // Percurso aprovado por Wallancy Raniery em 10/12/2026: 21 registros (AfroBraz uma vez só, no fim).
    assert.equal(lugares.length, 21);
    for (const n of ['Espaço Goma', 'Jybaa', 'Bar do Tião', 'Bloco na Barra', 'Picoos Bar']) assert.ok(lugares.includes(n), n);
  });
}

test('mensagem do WhatsApp: natural, com os dados preenchidos, sem tipo de evento', () => {
  assert.equal(montarMensagem({ nome: 'Ana', data: '2027-03-12', cidade: 'Itajubá', detalhes: 'Festa de aniversário à noite.' }),
    'Olá! Meu nome é Ana. Vi o site da Teréns e queria conversar sobre um show em Itajubá, no dia 12/03/2027.\n\nFesta de aniversário à noite.');
  assert.equal(montarMensagem({ nome: 'Ana' }), 'Olá! Meu nome é Ana. Vi o site da Teréns e queria conversar sobre um show.');
});

test('versionamento: acervo, créditos, histórico, originais e dados comerciais ficam fora do Git; manifesto, liberações e derivados liberados entram', () => {
  for (const f of ['midia/acervo.local.csv', 'midia/CREDITOS.local.md', 'conteudo/interno/historico.json', 'conteudo/comercial.local.json', 'midia/capa-aqui.jpg', 'saida/x']) {
    assert.match(git('check-ignore', '--no-index', f), new RegExp(f.split('/').pop().replace('.', '\\.')), `${f} ignorado`);
  }
  const candidatos = git('ls-files', '--others', '--cached', '--exclude-standard').split('\n');
  for (const f of ['midia/manifesto.csv', 'midia/liberacoes.csv', 'midia/gerado/gerado.json', '.github/workflows/pages.yml']) assert.ok(candidatos.includes(f), f);
  // Imagens versionadas: só derivados WebP em midia/gerado/ e a prévia/ícones de src/estaticos/.
  const imagens = candidatos.filter((c) => /\.(jpe?g|webp|png|gif|heic|zip)$/i.test(c));
  assert.deepEqual(imagens.filter((c) => !/^midia\/gerado\/[a-z0-9-]+\.webp$/.test(c) && !/^src\/estaticos\/(compartilhar\.jpg|icone-(32|180)\.png)$/.test(c)), [], 'nenhum original ou foto solta');
  assert.ok(!candidatos.some((c) => /\.local\.|interno\/|INVENTARIO/i.test(c)), 'nenhum arquivo interno entre os candidatos');
  assert.ok(!candidatos.some((c) => c.startsWith('src/marca/')), 'logotipos sem aprovação visual fora do repositório');
  // Cada derivado versionado vem de uma mídia aprovada e com autorização concedida (liberacoes.csv).
  const lib = new Map(fs.readFileSync(path.join(RAIZ, 'midia', 'liberacoes.csv'), 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).slice(1).map((l) => { const [id, status, autorizacao] = l.split(';'); return [id, { status, autorizacao }]; }));
  const derivados = JSON.parse(fs.readFileSync(path.join(RAIZ, 'midia', 'derivados.json'), 'utf8')).derivados;
  const gerado = JSON.parse(fs.readFileSync(path.join(RAIZ, 'midia', 'gerado', 'gerado.json'), 'utf8')).derivados;
  for (const c of imagens.filter((x) => x.startsWith('midia/gerado/'))) {
    const nome = c.split('/').pop();
    const id = Object.keys(gerado).find((k) => gerado[k].arquivos.some((a) => a.arquivo === nome));
    const origem = derivados.find((d) => d.id === id)?.origem;
    assert.deepEqual(lib.get(origem), { status: 'aprovado', autorizacao: 'concedida' }, `${c}: origem ${origem} liberada`);
  }
  const liberacoes = fs.readFileSync(path.join(RAIZ, 'midia', 'liberacoes.csv'), 'utf8');
  assert.match(liberacoes.split(/\r?\n/)[0], /^\uFEFF?id;status;autorizacao;credito_publico$/);
  assert.ok(!/observa|Liberada para|ChatGPT|fot[oó]grafo/i.test(liberacoes), 'liberações sem observações nem fotógrafo');
  const manifesto = fs.readFileSync(path.join(RAIZ, 'midia', 'manifesto.csv'), 'utf8');
  assert.match(manifesto.split(/\r?\n/)[0], /^﻿?id;tipo;arquivo_original;pasta_origem;sha256$/);
  assert.ok(!/ChatGPT|pendente|concedida|observa/i.test(manifesto), 'manifesto sem direitos nem observações');
});
