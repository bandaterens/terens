// Gerador estático da Banda Teréns (Node.js, sem dependências).
//   node scripts/construir.mjs --modo previa|rascunho|publicacao [--saida pasta]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { carregarProjeto, validarProjeto, situacaoMidia } from './lib/conteudo.mjs';
import { PortaoAprovacao, MODOS } from './lib/aprovacao.mjs';
import { html } from './lib/html.mjs';
import { montarPagina } from '../src/pagina.mjs';

export const RAIZ = path.resolve(import.meta.dirname, '..');
const hashCurto = (buf) => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 10);

// Junta src/css/site.css resolvendo @import url("...") recursivamente (ordem preservada).
export function empacotarCss(arquivo, vistos = new Set()) {
  const real = path.resolve(arquivo);
  if (vistos.has(real)) return '';
  vistos.add(real);
  const texto = fs.readFileSync(real, 'utf8');
  return texto.replace(/@import\s+url\(["']?([^"')]+)["']?\)\s*;?/g, (_, rel) =>
    `/* ── ${rel} ── */\n${empacotarCss(path.join(path.dirname(real), rel), vistos)}`);
}

function copiarPasta(de, para) {
  fs.mkdirSync(para, { recursive: true });
  for (const e of fs.readdirSync(de, { withFileTypes: true })) {
    const a = path.join(de, e.name), b = path.join(para, e.name);
    if (e.isDirectory()) copiarPasta(a, b); else fs.copyFileSync(a, b);
  }
}

function hashPasta(pasta) {
  const h = crypto.createHash('sha256');
  for (const f of fs.readdirSync(pasta, { recursive: true }).sort()) {
    const c = path.join(pasta, f);
    if (fs.statSync(c).isFile()) h.update(f).update(fs.readFileSync(c));
  }
  return h.digest('hex').slice(0, 10);
}

export function construir({ modo, raiz = RAIZ, projeto, saida, silencioso = false } = {}) {
  if (!MODOS.includes(modo)) throw new Error(`Use --modo ${MODOS.join('|')}`);
  const p = projeto ?? carregarProjeto(raiz);
  const erros = validarProjeto(p);
  if (erros.length) {
    const e = new Error(`Conteúdo inválido (${erros.length}):\n  - ${erros.join('\n  - ')}`);
    e.erros = erros;
    throw e;
  }
  const destino = path.resolve(saida ?? path.join(raiz, 'saida', modo));
  const portao = new PortaoAprovacao(p, modo);
  const src = path.join(raiz, 'src');
  const copias = new Map(); // destino relativo -> origem absoluta
  const creditos = new Set();

  const usar = (item, onde) => portao.usar(item, onde);
  const contatoLiberado = usar(p.conteudo.site.contato, 'site.contato');

  const registrarCredito = (idAcervo) => {
    const l = p.acervo.get(idAcervo);
    if (l?.tipo === 'foto' && l.credito_publico) creditos.add(l.credito_publico); // só créditos confirmados
  };

  const entradaGerada = (idDerivado) => {
    const d = p.derivados.get(idDerivado);
    const g = p.gerado.derivados?.[idDerivado];
    const linha = p.acervo.get(d.origem);
    if (!g) throw new Error(`Derivado "${idDerivado}" não foi gerado. Rode: npm run midia -- gerar`);
    if (g.sha256_origem !== linha.sha256) throw new Error(`Derivado "${idDerivado}" está desatualizado em relação ao original. Rode: npm run midia -- gerar`);
    for (const a of g.arquivos) {
      const origem = path.join(p.raiz, 'midia', 'gerado', a.arquivo);
      if (!fs.existsSync(origem)) throw new Error(`Arquivo gerado ausente: midia/gerado/${a.arquivo}`);
    }
    return { d, g, linha };
  };

  const ctx = {
    modo, c: p.conteudo, usar, contatoLiberado,
    // Missão artística (10/12/2026): nenhuma marca de pendência na tela, em modo nenhum. O rascunho
    // continua só local (noindex) e a publicação continua recusando o que não foi aprovado.
    marcaPendente: () => '',
    imagem(item, { classe, sizes, prioridade = false, celular, larguraMax } = {}) {
      const { g, linha } = entradaGerada(item.midia);
      registrarCredito(linha.id);
      const arquivos = g.arquivos.filter((a) => !larguraMax || a.largura <= larguraMax || a === g.arquivos[0]);
      for (const a of g.arquivos) copias.set(`img/${a.arquivo}`, path.join(p.raiz, 'midia', 'gerado', a.arquivo));
      const menor = arquivos[0];
      const srcset = arquivos.map((a) => `img/${a.arquivo} ${a.largura}w`).join(', ');
      const img = html`<img class="${classe}" src="img/${menor.arquivo}" srcset="${srcset}" sizes="${sizes}" width="${menor.largura}" height="${menor.altura}" alt="${item.alt}"${prioridade ? html` fetchpriority="high"` : html` loading="lazy"`} decoding="async">`;
      if (!celular) return img;
      const { g: gc, linha: lc } = entradaGerada(celular);
      registrarCredito(lc.id);
      for (const a of gc.arquivos) copias.set(`img/${a.arquivo}`, path.join(p.raiz, 'midia', 'gerado', a.arquivo));
      return html`<picture class="${classe}">
    <source media="(min-width: 44rem)" srcset="${srcset}" sizes="${sizes}">
    ${html`<img src="img/${gc.arquivos[0].arquivo}" width="${gc.arquivos[0].largura}" height="${gc.arquivos[0].altura}" alt="${item.alt}"${prioridade ? html` fetchpriority="high"` : html` loading="lazy"`} decoding="async">`}
  </picture>`;
    },
    // Luz ambiente: a menor versão da mesma foto, desfocada no CSS. Decorativa (alt vazio,
    // aria-hidden) e só existe quando a foto principal também foi liberada pelo portão.
    luz(idDerivado, classe, { credito = false } = {}) {
      const { g, linha } = entradaGerada(idDerivado);
      if (credito) registrarCredito(linha.id); // quando a luz é o único uso da foto na página
      const a = g.arquivos[0];
      copias.set(`img/${a.arquivo}`, path.join(p.raiz, 'midia', 'gerado', a.arquivo));
      return html`<img class="${classe}" src="img/${a.arquivo}" width="${a.largura}" height="${a.altura}" alt="" aria-hidden="true" loading="lazy" decoding="async">`;
    },
    // Foto decorativa (ex.: fundo do player): alt vazio; só chamada depois de o item passar pelo portão.
    decorativa(idDerivado, classe) {
      const { g, linha } = entradaGerada(idDerivado);
      registrarCredito(linha.id);
      const a = g.arquivos.find((x) => x.largura >= 1000) ?? g.arquivos[g.arquivos.length - 1];
      copias.set(`img/${a.arquivo}`, path.join(p.raiz, 'midia', 'gerado', a.arquivo));
      return html`<img class="${classe}" src="img/${a.arquivo}" width="${a.largura}" height="${a.altura}" alt="" loading="lazy" decoding="async">`;
    },
    corLuz(idDerivado) {
      const { g } = entradaGerada(idDerivado);
      return /^#[0-9A-F]{6}$/i.test(g.cor ?? '') ? g.cor : '#FDEC00';
    },
    dimensoes(idDerivado) {
      const { g } = entradaGerada(idDerivado);
      const a = g.arquivos[g.arquivos.length - 1];
      return { largura: a.largura, altura: a.altura };
    },
    maiorArquivo(idDerivado) {
      const { g } = entradaGerada(idDerivado);
      return `img/${g.arquivos[g.arquivos.length - 1].arquivo}`;
    },
    arquivoMarca(qual) {
      const item = p.conteudo.site.marca?.[qual];
      if (!item || !portao.usar(item, `site.marca.${qual}`)) return null;
      const linha = situacaoMidia(p, item.midia).linha;
      const rel = `marca/${linha.arquivo_original}`;
      const origem = path.join(src, 'marca', linha.arquivo_original);
      const sha = crypto.createHash('sha256').update(fs.readFileSync(origem)).digest('hex');
      if (sha !== linha.sha256) throw new Error(`Logotipo ${linha.id} difere do registrado no acervo (SHA-256)`);
      copias.set(rel, origem);
      return rel;
    },
    logo(classe, rotulo = 'Teréns', qual = 'principal') {
      const arq = ctx.arquivoMarca(qual);
      return arq ? html`<img class="${classe}" src="${arq}" alt="${rotulo}" width="1000" height="1000">` : null;
    },
    creditosUsados: () => [...creditos].sort(),
    direcao: null, // preenchido abaixo
    versaoCss: '', versaoJs: '',
  };

  // Direção visual (T03). Rascunho: todos os estudos + seletor. Prévia/publicação: só a
  // direção escolhida e aprovada; sem escolha aprovada, nenhuma (a publicação já está bloqueada).
  const dir = p.conteudo.site.direcao;
  if (dir) {
    const lista = modo === 'rascunho'
      ? (dir.status === 'fora' ? [] : dir.estudos)
      : (usar(dir, 'site.direcao') ? [dir.escolhida] : []);
    const cssDirecoes = Object.fromEntries(lista.map((id) => [id, empacotarCss(path.join(src, 'css', 'direcoes', `${id}.css`))]));
    ctx.direcao = lista.length ? {
      atual: dir.escolhida && lista.includes(dir.escolhida) ? dir.escolhida : lista[0],
      lista, nomes: dir.nomes ?? {}, seletor: modo === 'rascunho' && lista.length > 1, css: cssDirecoes,
      versao: hashCurto(Object.values(cssDirecoes).join('')),
    } : null;
  }

  // Recursos estáticos.
  const css = empacotarCss(path.join(src, 'css', 'site.css'));
  ctx.versaoCss = hashCurto(css);
  ctx.versaoJs = hashPasta(path.join(src, 'js'));

  const pagina = String(montarPagina(ctx));
  try {
    portao.conferir();
  } catch (e) {
    fs.rmSync(destino, { recursive: true, force: true }); // nunca deixa saída de publicação parcial
    throw e;
  }

  fs.rmSync(destino, { recursive: true, force: true });
  fs.mkdirSync(path.join(destino, 'css'), { recursive: true });
  fs.writeFileSync(path.join(destino, 'index.html'), pagina);
  fs.writeFileSync(path.join(destino, 'css', 'site.css'), css);
  copiarPasta(path.join(src, 'js'), path.join(destino, 'js'));
  for (const [id, texto] of Object.entries(ctx.direcao?.css ?? {})) fs.writeFileSync(path.join(destino, 'css', `direcao-${id}.css`), texto);
  // Ferramentas de estudo (seletor de direção): só no rascunho, nunca na prévia ou na publicação.
  if (modo === 'rascunho') copiarPasta(path.join(src, 'rascunho'), path.join(destino, 'rascunho'));
  copiarPasta(path.join(src, 'fontes'), path.join(destino, 'fontes'));
  copiarPasta(path.join(src, 'estaticos'), path.join(destino, 'estaticos'));
  for (const [rel, origem] of copias) {
    fs.mkdirSync(path.dirname(path.join(destino, rel)), { recursive: true });
    fs.copyFileSync(origem, path.join(destino, rel));
  }
  fs.writeFileSync(path.join(destino, 'robots.txt'), modo === 'publicacao' ? 'User-agent: *\nAllow: /\n' : 'User-agent: *\nDisallow: /\n');

  const unicos = (l) => [...new Map(l.map((x) => [x.onde.replace(/^(jsonld|rodape)\./, ''), x])).values()];
  const resumo = { modo, destino, omitidos: unicos(portao.omitidos), pendentesUsados: unicos(portao.pendentesUsados), arquivos: copias.size };
  fs.mkdirSync(path.join(raiz, 'saida', 'relatorios'), { recursive: true });
  if (!saida) fs.writeFileSync(path.join(raiz, 'saida', 'relatorios', `${modo}.json`), JSON.stringify(resumo, null, 1) + '\n');
  if (!silencioso) {
    console.log(`✓ ${modo}: ${path.relative(raiz, destino) || destino}`);
    console.log(`  omitidos (não aprovados ou sem autorização): ${resumo.omitidos.length}`);
    if (modo === 'rascunho') console.log(`  pendentes incluídos e marcados: ${resumo.pendentesUsados.length}  ⚠ uso local, não publicar`);
  }
  return resumo;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const i = process.argv.indexOf('--modo');
  const modo = i > 0 ? process.argv[i + 1] : undefined;
  const j = process.argv.indexOf('--saida');
  try {
    construir({ modo, saida: j > 0 ? process.argv[j + 1] : undefined });
  } catch (e) {
    console.error(`✗ ${e.message}`);
    process.exit(1);
  }
}
