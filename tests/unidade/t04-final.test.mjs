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
    const lugares = [...h.matchAll(/<li class="palcos__lugar">([^<]+)/g)].map((m) => m[1]);
    assert.equal(lugares[0], 'Sideral Café', 'Sideral Café em primeiro lugar');
    if (modo === 'previa') assert.ok(!/Espaço Goma|Jybaa|Picoos|class="pendente"|faixa-rascunho/.test(h), 'prévia sem lugares não confirmados nem marcas de pendência');
  });
}

test('mensagem do WhatsApp: natural, com os dados preenchidos, sem tipo de evento', () => {
  assert.equal(montarMensagem({ nome: 'Ana', data: '2027-03-12', cidade: 'Itajubá', detalhes: 'Festa de aniversário à noite.' }),
    'Olá! Meu nome é Ana. Vi o site da Teréns e queria conversar sobre um show em Itajubá, no dia 12/03/2027.\n\nFesta de aniversário à noite.');
  assert.equal(montarMensagem({ nome: 'Ana' }), 'Olá! Meu nome é Ana. Vi o site da Teréns e queria conversar sobre um show.');
});

test('versionamento: acervo, créditos, histórico e dados comerciais ficam fora do Git; manifesto entra', () => {
  for (const f of ['midia/acervo.local.csv', 'midia/CREDITOS.local.md', 'conteudo/interno/historico.json', 'conteudo/comercial.local.json', 'midia/gerado/gerado.json', 'saida/x']) {
    assert.match(git('check-ignore', '--no-index', f), new RegExp(f.split('/').pop().replace('.', '\\.')), `${f} ignorado`);
  }
  const candidatos = git('ls-files', '--others', '--cached', '--exclude-standard').split('\n');
  assert.ok(candidatos.includes('midia/manifesto.csv'));
  assert.ok(!candidatos.some((c) => /\.local\.|interno\/|\.(jpe?g|webp|png|zip)$|INVENTARIO/i.test(c)), 'nenhum arquivo interno ou foto entre os candidatos');
  const manifesto = fs.readFileSync(path.join(RAIZ, 'midia', 'manifesto.csv'), 'utf8');
  assert.match(manifesto.split(/\r?\n/)[0], /^﻿?id;tipo;arquivo_original;pasta_origem;sha256$/);
  assert.ok(!/ChatGPT|pendente|concedida|observa/i.test(manifesto), 'manifesto sem direitos nem observações');
});
