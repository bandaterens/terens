// Atalho multiplataforma: roda scripts/midia/preparar.py com o Python do ambiente local .venv.
//   npm run midia -- gerar
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const raiz = path.resolve(import.meta.dirname, '..');
const candidatos = [path.join(raiz, '.venv', 'Scripts', 'python.exe'), path.join(raiz, '.venv', 'bin', 'python')];
const python = candidatos.find((c) => fs.existsSync(c));
if (!python) {
  console.error('Ambiente .venv não encontrado. Crie com:\n  python -m venv .venv\n  .venv/Scripts/python -m pip install -r scripts/midia/requirements.txt   (Windows)\n  .venv/bin/python -m pip install -r scripts/midia/requirements.txt       (Linux/macOS)');
  process.exit(2);
}
const args = process.argv.slice(2);
const comando = args[0] === '--testes'
  ? ['-I', '-m', 'unittest', 'discover', '-s', path.join(raiz, 'scripts', 'midia', 'testes'), '-v']
  : ['-I', path.join(raiz, 'scripts', 'midia', 'preparar.py'), ...args];
const r = spawnSync(python, comando, { stdio: 'inherit', cwd: raiz });
process.exit(r.status ?? 1);
