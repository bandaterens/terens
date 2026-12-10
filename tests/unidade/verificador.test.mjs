import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { construir } from '../../scripts/construir.mjs';
import { verificar } from '../../scripts/verificar.mjs';
import { metadadosDaImagem } from '../../scripts/lib/imagens.mjs';
import { pastaTemporaria, RAIZ } from '../apoio.mjs';

function previaAlterada(alterar) {
  const dir = pastaTemporaria('verif');
  construir({ modo: 'previa', saida: dir, silencioso: true });
  const arq = path.join(dir, 'index.html');
  fs.writeFileSync(arq, alterar(fs.readFileSync(arq, 'utf8')));
  return verificar({ modo: 'previa', dir }).erros.join('\n');
}

test('acusa meta interna de ferramenta de IA', () => {
  assert.match(previaAlterada((h) => h.replace('<head>', '<head><meta name="claude:search" content="x">')), /meta interna de ferramenta de IA/);
});
test('acusa valor em reais e menção a cachê', () => {
  const e = previaAlterada((h) => h.replace('</main>', '<p>Cachê: R$ 999 por músico</p></main>'));
  assert.match(e, /valor em reais/);
  assert.match(e, /cachê/);
});
test('acusa script inline, style inline e evento inline', () => {
  const e = previaAlterada((h) => h.replace('</main>', '<script>x()</script><p style="color:red" onclick="x()">a</p></main>'));
  assert.match(e, /script inline proibido/);
  assert.match(e, /style="" proibido/);
  assert.match(e, /evento inline/);
});
test('acusa telefone nos dados estruturados e número visível', () => {
  assert.match(previaAlterada((h) => h.replace('</main>', '<p>(35) 99857-9312</p></main>')), /número de telefone do contato aparece/);
  assert.match(previaAlterada((h) => h.replace('"@type":"MusicGroup"', '"@type":"MusicGroup","telephone":"+55"')), /telefone nos dados estruturados/);
});
test('acusa recurso inexistente, host externo não permitido e endereço antigo', () => {
  const e = previaAlterada((h) => h.replace('</main>', '<img src="img/nao-existe.webp" alt=""><a href="https://exemplo.com/x" target="_blank" rel="noopener noreferrer">x</a><a href="https://wallancyraniery.github.io/terens/" target="_blank" rel="noopener noreferrer">y</a></main>'));
  assert.match(e, /recurso local inexistente: img\/nao-existe\.webp/);
  assert.match(e, /URL externa fora da lista permitida: https:\/\/exemplo\.com/);
  assert.match(e, /endereço antigo/);
});
test('acusa conteúdo pendente que vazou para a prévia', () => {
  assert.match(previaAlterada((h) => h.replace('</main>', '<p>A gente faz o contrário: leva os nossos trens pra onde tiver gente querendo cantar junto.</p></main>')), /conteúdo pendente publicado: origem-do-nome\.json/);
  assert.match(previaAlterada((h) => h.replace('</main>', '<p>Projeto pela Lei Aldir Blanc durante a pandemia.</p></main>')), /histórico interno na página/);
});
test('acusa ausência do skip link e do main', () => {
  const e = previaAlterada((h) => h.replace('<a class="pular" href="#conteudo">Pular para o conteúdo</a>', '').replace('<main id="conteudo" tabindex="-1">', '<div>').replace('</main>', '</div>'));
  assert.match(e, /falta <main id="conteudo">/);
  assert.match(e, /pular para o conteúdo/);
});

test('detecta EXIF/XMP/ICC em JPEG e WebP; aceita WebP limpo', () => {
  const exif = Buffer.from('Exif\0\0');
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0x00, exif.length + 2]), exif, Buffer.from([0xff, 0xd9])]);
  assert.deepEqual(metadadosDaImagem(jpeg).achados, ['EXIF']);
  const chunk = (id, dados) => { const b = Buffer.alloc(8); b.write(id, 0, 'latin1'); b.writeUInt32LE(dados.length, 4); return Buffer.concat([b, dados, dados.length & 1 ? Buffer.alloc(1) : Buffer.alloc(0)]); };
  const webp = (...cs) => { const corpo = Buffer.concat([Buffer.from('WEBP'), ...cs]); const h = Buffer.alloc(8); h.write('RIFF'); h.writeUInt32LE(corpo.length, 4); return Buffer.concat([h, corpo]); };
  assert.deepEqual(metadadosDaImagem(webp(chunk('VP8X', Buffer.alloc(10)), chunk('ICCP', Buffer.alloc(4)), chunk('EXIF', Buffer.alloc(3)), chunk('XMP ', Buffer.alloc(2)))).achados, ['ICC', 'EXIF', 'XMP']);
  assert.deepEqual(metadadosDaImagem(webp(chunk('VP8 ', Buffer.alloc(10)))).achados, []);
});

test('todas as imagens geradas em midia/gerado estão sem metadados', () => {
  const pasta = path.join(RAIZ, 'midia', 'gerado');
  const arqs = fs.existsSync(pasta) ? fs.readdirSync(pasta).filter((f) => f.endsWith('.webp')) : [];
  for (const f of arqs) assert.deepEqual(metadadosDaImagem(fs.readFileSync(path.join(pasta, f))).achados, [], f);
});
