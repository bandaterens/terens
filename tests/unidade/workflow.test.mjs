// Segurança do workflow de publicação (.github/workflows/pages.yml).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { RAIZ } from '../apoio.mjs';

const w = fs.readFileSync(path.join(RAIZ, '.github', 'workflows', 'pages.yml'), 'utf8');

test('workflow: só push na main (ou manual), nunca eventos de pull request de terceiros', () => {
  assert.match(w, /^on:\n  push:\n    branches: \[main\]\n  workflow_dispatch:\n/m);
  assert.ok(!/pull_request|issue_comment|workflow_run|repository_dispatch/.test(w));
});

test('workflow: permissões mínimas (leitura no geral; Pages e OIDC só no job de publicação)', () => {
  assert.match(w, /^permissions:\n  contents: read\n\n/m);
  assert.equal((w.match(/pages: write/g) ?? []).length, 1);
  assert.equal((w.match(/id-token: write/g) ?? []).length, 1);
  assert.ok(!/contents: write|write-all|actions: write|packages: write/.test(w));
  assert.match(w, /persist-credentials: false/);
});

test('workflow: só actions oficiais, fixadas por commit completo; sem segredos nem expressões em comandos', () => {
  const usos = [...w.matchAll(/uses:\s*(\S+)/g)].map((m) => m[1]);
  assert.deepEqual(usos.map((u) => u.split('@')[0]), ['actions/checkout', 'actions/setup-node', 'actions/upload-pages-artifact', 'actions/deploy-pages']);
  for (const u of usos) assert.match(u, /@[0-9a-f]{40}$/, `${u} fixada por SHA`);
  assert.ok(!/secrets\./.test(w));
  for (const m of w.matchAll(/run:\s*(.+)/g)) assert.ok(!/\$\{\{/.test(m[1]), `comando sem expressão: ${m[1]}`);
  assert.match(w, /path: saida\/publicacao/);
  assert.match(w, /construir\.mjs --modo publicacao/);
  assert.match(w, /verificar\.mjs --modo publicacao/);
});
