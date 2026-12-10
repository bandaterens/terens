import { test } from 'node:test';
import assert from 'node:assert/strict';
import { html, bruto, escapar, jsonEmScript, urlSegura } from '../../scripts/lib/html.mjs';

test('interpolação é escapada; html aninhado não é escapado de novo', () => {
  const nome = '<script>alert(1)</script>&"\'';
  const r = String(html`<p title="${nome}">${nome}${html`<b>${'x<'}</b>`}</p>`);
  assert.equal(r, `<p title="${escapar(nome)}">${escapar(nome)}<b>x&lt;</b></p>`);
  assert.ok(!r.includes('<script>'));
});

test('null, undefined e false viram vazio; listas são concatenadas', () => {
  assert.equal(String(html`${null}${undefined}${false}${['a', html`<i>b</i>`]}`), 'a<i>b</i>');
  assert.equal(String(bruto('<hr>')), '<hr>');
});

test('JSON-LD não consegue fechar a tag script', () => {
  const s = String(jsonEmScript({ x: '</script><script>alert(1)</script>' }));
  assert.ok(!s.includes('</script>'));
  assert.deepEqual(JSON.parse(s), { x: '</script><script>alert(1)</script>' });
});

test('urlSegura recusa esquemas perigosos e travessia', () => {
  for (const u of ['javascript:alert(1)', 'data:text/html,x', 'http://inseguro.com', '../segredo', 'img/"onerror=x']) assert.throws(() => urlSegura(u), /não permitida/);
  for (const u of ['https://wa.me/55', 'img/a-640.webp', '#contato']) assert.equal(urlSegura(u), u);
});
