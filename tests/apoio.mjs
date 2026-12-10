// Utilidades dos testes unitários: carrega o projeto real e devolve cópias
// independentes, que cada teste pode alterar sem tocar nos arquivos.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { carregarProjeto } from '../scripts/lib/conteudo.mjs';

export const RAIZ = path.resolve(import.meta.dirname, '..');
const base = carregarProjeto(RAIZ);

export function copiaProjeto() {
  const acervoLinhas = base.acervoLinhas.map((l) => ({ ...l }));
  return {
    raiz: base.raiz,
    conteudo: structuredClone(base.conteudo),
    acervoLinhas,
    acervo: new Map(acervoLinhas.map((l) => [l.id, l])),
    derivados: new Map([...base.derivados].map(([k, v]) => [k, structuredClone(v)])),
    gerado: structuredClone(base.gerado),
  };
}

export const midiaGerada = () => Object.keys(base.gerado.derivados ?? {}).length > 0;
const temporarias = [];
process.on('exit', () => { for (const d of temporarias) fs.rmSync(d, { recursive: true, force: true }); });
export const pastaTemporaria = (nome) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), `terens-${nome}-`)); temporarias.push(d); return d; };
