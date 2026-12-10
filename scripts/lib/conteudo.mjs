// Carrega e valida a fonte única de verdade: conteudo/*.json, midia/manifesto.csv (+ acervo.local.csv),
// midia/derivados.json e o registro gerado midia/gerado/gerado.json.
import fs from 'node:fs';
import path from 'node:path';
import { analisarCsv } from './csv.mjs';

export const ARQUIVOS_CONTEUDO = [
  'site', 'abertura', 'origem-do-nome', 'videos', 'banda', 'lugares', 'recados', 'galeria',
];
export const STATUS = ['aprovado', 'pendente', 'fora'];
export const AUTORIZACAO = ['pendente', 'concedida', 'negada'];

const lerJson = (arq) => {
  try { return JSON.parse(fs.readFileSync(arq, 'utf8')); }
  catch (e) { throw new Error(`JSON inválido em ${arq}: ${e.message}`); }
};

export function carregarProjeto(raiz) {
  const conteudo = {};
  for (const nome of ARQUIVOS_CONTEUDO) conteudo[nome] = lerJson(path.join(raiz, 'conteudo', `${nome}.json`));
  const { linhas, manifesto, liberacoes, acervoLocal } = carregarAcervo(raiz);
  const acervo = new Map(linhas.map((l) => [l.id, l]));
  const derivados = new Map(lerJson(path.join(raiz, 'midia', 'derivados.json')).derivados.map((d) => [d.id, d]));
  const arqGerado = path.join(raiz, 'midia', 'gerado', 'gerado.json');
  const gerado = fs.existsSync(arqGerado) ? lerJson(arqGerado) : { derivados: {} };
  return { raiz, conteudo, acervo, acervoLinhas: linhas, manifesto, liberacoes, acervoLocal, derivados, gerado };
}

// Acervo de mídia em duas partes (T04 final):
//  - midia/manifesto.csv (versionado): id, tipo, arquivo, pasta e SHA-256 do que o site usa;
//  - midia/acervo.local.csv (fora do Git): o registro completo, com créditos, autorizações e observações.
//  - midia/liberacoes.csv (versionado, publicação no GitHub Pages): id, status, autorização e crédito
//    público, gerado do acervo local por `npm run midia -- manifesto`. Sem observações nem fotógrafo.
// Sem o acervo local (clone novo, compilação no GitHub), vale o que está em liberacoes.csv; mídia que não
// estiver lá conta como pendente: a prévia omite e a publicação bloqueia.
export function carregarAcervo(raiz) {
  const ler = (n) => { const a = path.join(raiz, 'midia', n); return fs.existsSync(a) ? analisarCsv(fs.readFileSync(a, 'utf8')) : null; };
  const manifesto = ler('manifesto.csv') ?? [];
  const liberacoes = ler('liberacoes.csv') ?? [];
  const local = ler('acervo.local.csv');
  const lib = new Map(liberacoes.map((l) => [l.id, l]));
  const linhas = local ?? manifesto.map((l) => ({
    ...l, grupo: '', fotografo: '', observacao: '',
    credito_publico: lib.get(l.id)?.credito_publico ?? '',
    autorizacao: lib.get(l.id)?.autorizacao ?? 'pendente',
    status: lib.get(l.id)?.status ?? 'pendente',
  }));
  return { linhas, manifesto, liberacoes, acervoLocal: Boolean(local) };
}

// Percorre todo objeto com "status" dentro dos arquivos de conteúdo.
export function* itensComStatus(obj, caminho = '') {
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i++) yield* itensComStatus(obj[i], `${caminho}[${obj[i]?.id ?? i}]`);
  } else if (obj && typeof obj === 'object') {
    if ('status' in obj) yield { item: obj, caminho };
    for (const [k, v] of Object.entries(obj)) if (k !== 'revisao' && typeof v === 'object') yield* itensComStatus(v, caminho ? `${caminho}.${k}` : k);
  }
}

export function validarProjeto(p) {
  const erros = [];
  for (const [nome, dados] of Object.entries(p.conteudo)) {
    if (!dados.revisao || !('aprovado_por' in dados.revisao)) erros.push(`${nome}.json: falta o bloco "revisao" com "aprovado_por"`);
    const ids = new Set();
    for (const { item, caminho } of itensComStatus(dados)) {
      const onde = `${nome}.json ${caminho}`;
      if (!STATUS.includes(item.status)) erros.push(`${onde}: status "${item.status}" inválido (use ${STATUS.join(', ')})`);
      if (item.status !== 'fora' && !item.fonte) erros.push(`${onde}: falta "fonte"`);
      if (item.id) { if (ids.has(item.id)) erros.push(`${onde}: id repetido "${item.id}"`); ids.add(item.id); }
      if (item.midia && !p.derivados.has(item.midia) && !p.acervo.has(item.midia)) erros.push(`${onde}: mídia "${item.midia}" não existe em derivados.json nem em acervo.csv`);
      if (item.midia && item.status !== 'fora' && !item.alt && !p.acervo.get(item.midia)?.tipo?.startsWith('marca')) erros.push(`${onde}: imagem sem texto alternativo ("alt")`);
    }
  }
  const colunas = ['id', 'tipo', 'arquivo_original', 'pasta_origem', 'sha256', 'grupo', 'fotografo', 'credito_publico', 'autorizacao', 'status'];
  const porId = new Map(p.acervoLinhas.map((l) => [l.id, l]));
  for (const m of p.manifesto ?? []) {
    const l = porId.get(m.id);
    if (!l) erros.push(`manifesto.csv ${m.id}: não existe no acervo local`);
    else if (l.sha256 !== m.sha256 || l.arquivo_original !== m.arquivo_original) erros.push(`manifesto.csv ${m.id}: difere do acervo local (rode: npm run midia -- manifesto)`);
  }
  // Com o acervo local presente, as liberações versionadas precisam bater com ele (nada publica sem registro).
  if (p.acervoLocal) {
    for (const v of p.liberacoes ?? []) {
      const l = porId.get(v.id);
      if (!l || l.status !== v.status || l.autorizacao !== v.autorizacao || (l.credito_publico ?? '') !== (v.credito_publico ?? '')) erros.push(`liberacoes.csv ${v.id}: difere do acervo local (rode: npm run midia -- manifesto)`);
    }
    if ((p.liberacoes ?? []).length !== (p.manifesto ?? []).length) erros.push('liberacoes.csv: não acompanha o manifesto (rode: npm run midia -- manifesto)');
  }
  for (const d of p.derivados.values()) if (p.manifesto?.length && !p.manifesto.some((m) => m.id === d.origem)) erros.push(`derivados.json ${d.id}: origem "${d.origem}" fora do manifesto (rode: npm run midia -- manifesto)`);
  for (const l of p.acervoLinhas) {
    for (const c of colunas) if (!(c in l)) { erros.push(`acervo: coluna "${c}" ausente`); break; }
    if (!STATUS.includes(l.status)) erros.push(`acervo ${l.id}: status "${l.status}" inválido`);
    if (!AUTORIZACAO.includes(l.autorizacao)) erros.push(`acervo ${l.id}: autorização "${l.autorizacao}" inválida`);
    if (!/^[0-9a-f]{64}$/.test(l.sha256)) erros.push(`acervo ${l.id}: sha256 ausente ou inválido`);
  }
  const dir = p.conteudo.site?.direcao;
  if (dir) {
    for (const e of dir.estudos ?? []) {
      if (!/^[a-z]{1,8}$/.test(e)) erros.push(`site.json direcao: id de estudo inválido "${e}"`);
      else if (!fs.existsSync(path.join(p.raiz, 'src', 'css', 'direcoes', `${e}.css`))) erros.push(`site.json direcao: falta src/css/direcoes/${e}.css`);
    }
    if (dir.escolhida !== null && !dir.estudos?.includes(dir.escolhida)) erros.push(`site.json direcao: escolhida "${dir.escolhida}" não está em estudos`);
    if (dir.status === 'aprovado' && !dir.escolhida) erros.push('site.json direcao: aprovada sem "escolhida"');
  }
  for (const d of p.derivados.values()) {
    if (!p.acervo.has(d.origem)) erros.push(`derivados.json ${d.id}: origem "${d.origem}" não existe no acervo`);
  }
  return erros;
}

// Situação de publicação de uma mídia (id de derivado ou do acervo).
export function situacaoMidia(p, id) {
  const deriv = p.derivados.get(id);
  const linha = p.acervo.get(deriv ? deriv.origem : id);
  if (!linha) return { publicavel: false, existe: false, motivo: `mídia "${id}" inexistente` };
  const motivos = [];
  if (linha.status !== 'aprovado') motivos.push(`status ${linha.status}`);
  if (linha.autorizacao !== 'concedida') motivos.push(`autorização ${linha.autorizacao}`);
  // Missão artística (10/12/2026): crédito não trava a foto; o rodapé mostra só os créditos confirmados.
  return { publicavel: motivos.length === 0, existe: true, linha, derivado: deriv, fora: linha.status === 'fora', motivo: motivos.join(', ') };
}
