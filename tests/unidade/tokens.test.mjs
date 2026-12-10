// Contraste dos tokens de cor (WCAG 2.x). Mede as duas paletas aprovadas na T02.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { RAIZ } from '../apoio.mjs';

const css = fs.readFileSync(path.join(RAIZ, 'src/css/tokens.css'), 'utf8');
const token = (nome, bloco = css) => bloco.match(new RegExp(`--${nome}:\\s*(#[0-9A-Fa-f]{6})`))[1];
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

test('paletas oficiais registradas nos tokens', () => {
  assert.equal(token('amarelo'), '#FDEC00');
  assert.equal(token('grafite'), '#353938');
  const alt = css.slice(css.indexOf('[data-paleta="alternativa"]'));
  assert.equal(token('amarelo', alt), '#FFEC4B');
  assert.equal(token('grafite', alt), '#363634');
});

const pares = [
  ['amarelo', 'grafite', 7], ['papel', 'grafite', 7], ['papel', 'grafite-profundo', 7],
  ['papel-suave', 'grafite', 4.5], ['papel-suave', 'grafite-profundo', 4.5], ['papel-suave', 'grafite-noite', 4.5],
  ['grafite', 'papel', 7], ['amarelo', 'grafite-noite', 7],
];
for (const [a, b, min] of pares) {
  test(`contraste ${a} × ${b} ≥ ${min}:1`, () => {
    const r = contraste(token(a), token(b));
    assert.ok(r >= min, `${r.toFixed(2)}:1`);
  });
}
test('paleta alternativa: amarelo × grafite ≥ 7:1', () => {
  const alt = css.slice(css.indexOf('[data-paleta="alternativa"]'));
  assert.ok(contraste(token('amarelo', alt), token('grafite', alt)) >= 7);
});
