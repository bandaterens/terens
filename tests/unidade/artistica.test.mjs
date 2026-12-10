// Missão artística (10/12/2026): regras verificáveis da página.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { construir } from '../../scripts/construir.mjs';
import { midiaGerada, pastaTemporaria, RAIZ } from '../apoio.mjs';

const SEM_MIDIA = !midiaGerada() && 'mídia gerada ausente (rode npm run midia -- gerar)';
const pagina = (modo) => {
  const dir = pastaTemporaria(`art-${modo}`);
  construir({ modo, saida: dir, silencioso: true });
  return { dir, h: fs.readFileSync(path.join(dir, 'index.html'), 'utf8') };
};
const visivel = (h) => h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<head[\s\S]*?<\/head>/, ' ')
  .replace(/<[^>]*class="visualmente-oculto"[^>]*>[^<]*<\/[a-z0-9]+>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('CSS: no máximo duas fontes (locais, woff2, com OFL) e quatro tamanhos além do logotipo', () => {
  const css = fs.readdirSync(path.join(RAIZ, 'src/css'), { recursive: true }).filter((f) => f.endsWith('.css'))
    .map((f) => fs.readFileSync(path.join(RAIZ, 'src/css', f), 'utf8')).join('\n');
  // var(--fonte-texto) / var(--fonte-nome) são os tokens das duas fontes (tokens.css), não famílias novas.
  const familias = new Set([...css.matchAll(/font-family:\s*"?([^";]+?)"?;/g)].map((m) => m[1]).filter((v) => !/^var\(--fonte-(texto|nome)\)$/.test(v)));
  assert.deepEqual([...familias].sort(), ['Archivo', 'Bebas Neue']);
  for (const m of css.matchAll(/src:\s*url\("([^"]+)"\)/g)) assert.match(m[1], /\.woff2$/);
  for (const pasta of ['archivo', 'bebas-neue']) assert.ok(fs.existsSync(path.join(RAIZ, 'src/fontes', pasta, 'OFL.txt')));
  const tamanhos = new Set([...css.matchAll(/font(?:-size)?:[^;]*?var\(--(t[1-4]|t-logo)\)/g)].map((m) => m[1]));
  assert.ok(tamanhos.size <= 5, [...tamanhos].join());
  assert.ok(![...css.matchAll(/font-size:\s*([^;]+);/g)].some((m) => !/^var\(--t([1-4]|-logo)\)$|^inherit$/.test(m[1].trim())), 'só tokens de tamanho');
  assert.ok(!/serif;|Georgia|Times|system-ui|Segoe UI|Roboto/.test(css.replaceAll('sans-serif', '')), 'nenhuma fonte serifada ou do sistema');
});

test('sem configuração de Netlify', () => {
  const nomes = fs.readdirSync(RAIZ, { recursive: true }).filter((f) => !/node_modules|\.venv|saida|midia[\\/]gerado/.test(f));
  assert.ok(!nomes.some((f) => /netlify/i.test(f)));
});

for (const modo of ['previa', 'rascunho']) {
  test(`${modo}: ordem, menu, abertura sem foto e nada interno ou inventado na tela`, { skip: SEM_MIDIA }, () => {
    const { h } = pagina(modo);
    const t = visivel(h);
    assert.deepEqual([...h.matchAll(/class="navegacao__link" href="#([a-z]+)">([^<]+)</g)].map((m) => m[2]), ['Música', 'Registros', 'Banda', 'Shows']);
    const ordem = ['inicio', 'musica', 'fotos', 'banda', 'shows'].map((id) => h.indexOf(`<section class="${id === 'inicio' ? 'abertura' : 'secao'}`, 0) >= 0 && h.indexOf(`id="${id}"`));
    assert.deepEqual([...ordem].sort((a, b) => a - b), ordem, 'ordem das seções');
    const abertura = h.slice(h.indexOf('id="inicio"'), h.indexOf('id="musica"'));
    assert.ok(!/<img(?![^>]*abertura__logo)/.test(abertura), 'abertura sem foto');
    assert.match(abertura, />Ouvir</); assert.match(abertura, />Chamar para tocar</);
    assert.ok(!/Um milhão de janelas/.test(t), 'janelas não explicadas');
    assert.ok(!/pendente|rascunho|estudo|autoriza|crédito pendente|\b\d+\s*\/\s*\d+\b|\d+ de \d+/i.test(t), 'sem marcas internas ou contadores');
    assert.ok(!/Por onde a Teréns|Contato para shows|Conversar no WhatsApp|O YouTube só|Do maracatu/.test(t), 'sem frases que não são da banda na tela');
    assert.match(t, /Wallancy Raniery voz e violão Gabriel de Oliveira voz e percussão Ramiro Valim voz e guitarra Bruno Kikuchi baixo Fabio Castro bateria/);
    assert.ok(!/\shref="\/|\ssrc="\//.test(h), 'caminhos relativos (GitHub Pages)');
    assert.ok(!/autoplay/.test(h), 'nada toca sozinho');
    assert.equal((h.match(/class="janela janela--/g) ?? []).length, 29, 'registros: todas as fotos menos as duplicadas (e a da capa)');
  });
}
