// Leitor de CSV sem dependências, compatível com o dialeto real do projeto:
// BOM UTF-8 opcional, cabeçalho obrigatório, delimitador ";" (ou "," / tab, detectado
// pelo cabeçalho), campos entre aspas com aspas duplicadas e quebras de linha internas,
// finais de linha LF ou CRLF.

const DELIMITADORES = [';', ',', '\t'];

export function detectarDelimitador(texto) {
  const primeira = texto.split(/\r?\n/, 1)[0] ?? '';
  let melhor = ';';
  let max = -1;
  for (const d of DELIMITADORES) {
    const n = primeira.split(d).length - 1;
    if (n > max) { max = n; melhor = d; }
  }
  return melhor;
}

export function analisarCsv(texto, { delimitador } = {}) {
  if (texto.charCodeAt(0) === 0xfeff) texto = texto.slice(1);
  const d = delimitador ?? detectarDelimitador(texto);
  const linhas = [];
  let campo = '';
  let linha = [];
  let aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (aspas) {
      if (c === '"') {
        if (texto[i + 1] === '"') { campo += '"'; i++; } else aspas = false;
      } else campo += c;
      continue;
    }
    if (c === '"' && campo === '') aspas = true;
    else if (c === d) { linha.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++;
      linha.push(campo); campo = '';
      linhas.push(linha); linha = [];
    } else campo += c;
  }
  if (aspas) throw new Error('CSV inválido: aspas não fechadas');
  if (campo !== '' || linha.length) { linha.push(campo); linhas.push(linha); }
  const naoVazias = linhas.filter((l) => !(l.length === 1 && l[0].trim() === ''));
  if (!naoVazias.length) return [];
  const cabecalho = naoVazias[0].map((h) => h.trim().toLowerCase());
  return naoVazias.slice(1).map((l, n) => {
    if (l.length !== cabecalho.length) {
      throw new Error(`CSV inválido: linha ${n + 2} tem ${l.length} campos, cabeçalho tem ${cabecalho.length}`);
    }
    return Object.fromEntries(cabecalho.map((h, k) => [h, l[k].trim()]));
  });
}
