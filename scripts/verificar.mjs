// Verificação estática de uma saída compilada (segunda barreira, independente do gerador).
//   node scripts/verificar.mjs --modo previa|publicacao|rascunho
import fs from 'node:fs';
import path from 'node:path';
import { carregarProjeto, itensComStatus, situacaoMidia } from './lib/conteudo.mjs';
import { metadadosDaImagem } from './lib/imagens.mjs';

const RAIZ = path.resolve(import.meta.dirname, '..');
export const HOSTS_PERMITIDOS = ['www.youtube.com', 'www.youtube-nocookie.com', 'wa.me', 'www.instagram.com', 'www.facebook.com', 'schema.org'];
const ORCAMENTO_IMAGEM = 400 * 1024;

const attrs = (htmlTxt, nome) => [...htmlTxt.matchAll(new RegExp(`\\s${nome}="([^"]*)"`, 'g'))].map((m) => m[1]);
const decodificar = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

export function verificar({ modo, dir, projeto, raiz = RAIZ }) {
  const erros = [];
  const avisos = [];
  const p = projeto ?? carregarProjeto(raiz);
  const arqIndex = path.join(dir, 'index.html');
  if (!fs.existsSync(arqIndex)) return { erros: [`${arqIndex} não existe: compile antes`], avisos };
  const h = fs.readFileSync(arqIndex, 'utf8');
  const texto = decodificar(h);

  // 1. Estrutura e acessibilidade mínima
  if (!/<html lang="pt-BR"[ >]/.test(h)) erros.push('html sem lang="pt-BR"');
  if ((h.match(/<h1[\s>]/g) ?? []).length !== 1) erros.push('a página deve ter exatamente um <h1>');
  if (!/<main id="conteudo"/.test(h)) erros.push('falta <main id="conteudo">');
  if (!/<nav [^>]*aria-label="Seções"/.test(h)) erros.push('falta <nav aria-label="Seções">');
  const corpo = h.slice(h.indexOf('<body'));
  const primeiroLink = corpo.match(/<a [^>]*>/)?.[0] ?? '';
  if (!primeiroLink.includes('href="#conteudo"')) erros.push('o primeiro link do <body> deve ser o "pular para o conteúdo" (#conteudo)');
  for (const id of attrs(h, 'href').filter((x) => x.startsWith('#')).map((x) => x.slice(1))) {
    if (!new RegExp(`\\sid="${id}"`).test(h)) erros.push(`âncora #${id} sem destino`);
  }
  for (const img of h.match(/<img\b[^>]*>/g) ?? []) if (!/\salt="/.test(img)) erros.push(`imagem sem alt: ${img.slice(0, 80)}`);

  // 2. Segurança
  const csp = h.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
  if (!csp) erros.push('falta Content-Security-Policy');
  else if (/unsafe-inline|unsafe-eval/.test(csp)) erros.push('CSP com unsafe-inline/unsafe-eval');
  for (const s of h.match(/<script\b[^>]*>/g) ?? []) {
    if (!/type="application\/ld\+json"/.test(s) && !/\ssrc="/.test(s)) erros.push(`script inline proibido: ${s}`);
  }
  if (/<style[\s>]/.test(h)) erros.push('<style> inline proibido (CSP)');
  if (/\sstyle="/.test(h)) erros.push('atributo style="" proibido (CSP)');
  if (/\son[a-z]+="/i.test(h)) erros.push('atributo de evento inline (on...) proibido');
  for (const a of h.match(/<a\b[^>]*target="_blank"[^>]*>/g) ?? []) if (!/rel="[^"]*noopener[^"]*noreferrer/.test(a)) erros.push(`link externo sem rel="noopener noreferrer": ${a.slice(0, 90)}`);
  for (const f of fs.readdirSync(path.join(dir, 'js'))) {
    const js = fs.readFileSync(path.join(dir, 'js', f), 'utf8');
    for (const proibido of ['eval(', 'new Function', 'innerHTML', 'outerHTML', 'insertAdjacentHTML', 'document.write']) {
      if (js.includes(proibido)) erros.push(`js/${f}: uso proibido de ${proibido}`);
    }
  }

  // 3. Conteúdo proibido
  for (const m of h.match(/<meta\b[^>]*>/g) ?? []) if (/claude|chatgpt|openai|anthropic|\bgpt\b|copilot|gemini/i.test(m)) erros.push(`meta interna de ferramenta de IA: ${m}`);
  if (/R\$\s*\d/.test(texto)) erros.push('valor em reais encontrado na página (valores comerciais não podem ser publicados)');
  if (/cach[êe]/i.test(texto)) erros.push('menção a cachê encontrada na página');
  const ld = h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  if (ld) {
    let dados;
    try { dados = JSON.parse(ld); } catch { erros.push('JSON-LD inválido'); }
    if (dados?.telephone) erros.push('telefone nos dados estruturados (proibido, T04 final)');
  }

  // 4. Referências locais e externas
  const refs = [...attrs(h, 'src'), ...attrs(h, 'href'), ...attrs(h, 'srcset').flatMap((s) => s.split(',').map((x) => x.trim().split(/\s+/)[0]))];
  const css = fs.readFileSync(path.join(dir, 'css', 'site.css'), 'utf8');
  const refsCss = [...css.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map((m) => m[1]).filter((u) => !u.startsWith('#') && !u.startsWith('data:'));
  for (const r of refs) {
    const u = decodificar(r);
    if (u.startsWith('#') || u === '') continue;
    if (/^https:\/\//.test(u)) {
      const host = new URL(u).host;
      const siteHost = (p.conteudo.site.endereco.status === 'aprovado' || (modo === 'rascunho' && p.conteudo.site.endereco.status !== 'fora')) ? new URL(p.conteudo.site.endereco.url).host : null;
      if (!HOSTS_PERMITIDOS.includes(host) && host !== siteHost) erros.push(`URL externa fora da lista permitida: ${u}`);
      continue;
    }
    if (/^[a-z]+:/i.test(u)) { erros.push(`esquema de URL não permitido: ${u}`); continue; }
    const local = path.join(dir, u.split(/[?#]/)[0]);
    if (!fs.existsSync(local)) erros.push(`recurso local inexistente: ${u}`);
  }
  for (const r of refsCss) if (!fs.existsSync(path.join(dir, 'css', r.split(/[?#]/)[0]))) erros.push(`recurso do CSS inexistente: ${r}`);
  if (/wallancyraniery\.github\.io/.test(h)) erros.push('endereço antigo (wallancyraniery.github.io) encontrado');

  // 5. Imagens: metadados, orçamento e autorização (conferida de novo, fora do gerador)
  const arquivoParaMidia = new Map();
  for (const [id, g] of Object.entries(p.gerado.derivados ?? {})) for (const a of g.arquivos) arquivoParaMidia.set(a.arquivo, id);
  const pastaImg = path.join(dir, 'img');
  if (fs.existsSync(pastaImg)) {
    for (const f of fs.readdirSync(pastaImg)) {
      const buf = fs.readFileSync(path.join(pastaImg, f));
      const meta = metadadosDaImagem(buf);
      if (meta.achados.length) erros.push(`img/${f}: metadados presentes (${meta.achados.join(', ')})`);
      if (buf.length > ORCAMENTO_IMAGEM) avisos.push(`img/${f}: ${Math.round(buf.length / 1024)} KB, acima do orçamento de ${ORCAMENTO_IMAGEM / 1024} KB`);
      const id = arquivoParaMidia.get(f);
      if (!id) erros.push(`img/${f}: imagem sem registro em midia/gerado/gerado.json`);
      else if (modo !== 'rascunho' && !situacaoMidia(p, id).publicavel) erros.push(`img/${f}: mídia ${id} sem autorização/crédito, não poderia estar nesta saída`);
    }
  }
  const pastaMarca = path.join(dir, 'marca');
  if (fs.existsSync(pastaMarca) && modo !== 'rascunho') {
    for (const f of fs.readdirSync(pastaMarca)) {
      const linha = p.acervoLinhas.find((l) => l.pasta_origem === 'marca' && l.arquivo_original === f);
      if (!linha || !situacaoMidia(p, linha.id).publicavel) erros.push(`marca/${f}: logotipo sem aprovação registrada no acervo`);
    }
  }

  // 6. Licenças das fontes
  const pastaFontes = path.join(dir, 'fontes');
  for (const sub of fs.existsSync(pastaFontes) ? fs.readdirSync(pastaFontes) : []) {
    const arqs = fs.readdirSync(path.join(pastaFontes, sub));
    if (arqs.some((a) => a.endsWith('.woff2')) && !arqs.some((a) => /^(OFL|LICEN[CS]E)/i.test(a))) erros.push(`fontes/${sub}: fonte distribuída sem arquivo de licença`);
  }

  // 7. Regras por modo e vazamento de conteúdo pendente
  // T04 final: o número do contato não aparece em texto visível, metadados, JSON-LD ou Open Graph;
  // só em href="https://wa.me/..." e no atributo data-whatsapp do formulário.
  const numero = p.conteudo.site?.contato?.whatsapp;
  if (numero) {
    const semPermitidos = h.replaceAll(`https://wa.me/${numero}`, '').replaceAll(`data-whatsapp="${numero}"`, '');
    const finais = numero.slice(-8);
    const formatado = new RegExp(`${finais.slice(0, 4)}[\\s.-]?${finais.slice(4)}`);
    if (semPermitidos.includes(numero) || formatado.test(semPermitidos)) erros.push('número de telefone do contato aparece fora do link do WhatsApp');
  }
  // T04 final: o histórico (linha do tempo) é só material interno; não pode aparecer na página.
  const arqHistorico = path.join(raiz, 'conteudo', 'interno', 'historico.json');
  if (fs.existsSync(arqHistorico)) {
    const textoPagina = h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    for (const m of JSON.parse(fs.readFileSync(arqHistorico, 'utf8')).marcos ?? []) {
      if (m.texto?.length >= 12 && textoPagina.includes(m.texto)) erros.push(`histórico interno na página: "${m.texto.slice(0, 40)}…"`);
    }
  }
  // Ajuste T04: nenhuma duração, quantidade de horas ou lógica de pacote no site, em nenhum modo.
  const visivel = h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ');
  for (const m of visivel.matchAll(/(\bcerca de \d|\b\d+\s*h\s*\d{0,2}\b|\b\d+\s*horas?\b|\bpacotes?\b|\bpre[çc]os?\b|\bvalores?\b)/gi)) erros.push(`texto comercial ou de duração na página: "${m[0]}" (ajuste T04)`);
  // Direção visual (T03): fora do rascunho, nada de seletor nem de CSS de direção não escolhida.
  const direcaoHtml = h.match(/<html[^>]* data-direcao="([a-z]+)"/)?.[1] ?? null;
  const cssDirecoes = fs.existsSync(path.join(dir, 'css')) ? fs.readdirSync(path.join(dir, 'css')).filter((n) => /^direcao-/.test(n)) : [];
  if (modo !== 'rascunho') {
    if (/data-seletor-direcao|seletor-direcao\./.test(h)) erros.push('seletor de direção fora do rascunho');
    if (fs.existsSync(path.join(dir, 'rascunho'))) erros.push('pasta rascunho/ (ferramentas de estudo) fora do rascunho');
    const esperado = direcaoHtml ? [`direcao-${direcaoHtml}.css`] : [];
    if (cssDirecoes.join() !== esperado.join()) erros.push(`CSS de direção inesperado: [${cssDirecoes}] (esperado [${esperado}])`);
    for (const m of h.matchAll(/href="css\/(direcao-[a-z]+\.css)/g)) if (!esperado.includes(m[1])) erros.push(`link para CSS de direção não escolhida: ${m[1]}`);
  }
  const robots = fs.existsSync(path.join(dir, 'robots.txt')) ? fs.readFileSync(path.join(dir, 'robots.txt'), 'utf8') : '';
  const temNoindex = /<meta name="robots" content="noindex/.test(h);
  if (modo === 'publicacao') {
    if (temNoindex || /Disallow: \//.test(robots)) erros.push('publicação não pode ter noindex/Disallow');
    if (/class="pendente"|faixa-rascunho/.test(h)) erros.push('marcas de rascunho na publicação');
  } else {
    if (!temNoindex) erros.push(`modo ${modo} deve ter <meta name="robots" content="noindex">`);
    if (!/Disallow: \//.test(robots)) erros.push(`modo ${modo} deve ter robots.txt com Disallow`);
  }
  if (modo === 'previa' && /class="pendente"|faixa-rascunho/.test(h)) erros.push('marcas de rascunho na prévia');
  if (modo !== 'rascunho') {
    for (const [nome, dados] of Object.entries(p.conteudo)) {
      for (const { item, caminho } of itensComStatus(dados)) {
        if (item.status === 'aprovado') continue;
        for (const campo of ['texto', 'nome', 'duracao']) {
          const v = item[campo];
          if (typeof v === 'string' && v.length >= 12 && texto.includes(v)) erros.push(`conteúdo ${item.status} publicado: ${nome}.json ${caminho}.${campo}`);
        }
      }
    }
  } else {
    avisos.push('saída de RASCUNHO: contém pendências marcadas. Uso exclusivamente local, nunca publicar.');
  }
  return { erros, avisos };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const i = process.argv.indexOf('--modo');
  const modo = i > 0 ? process.argv[i + 1] : 'previa';
  const j = process.argv.indexOf('--dir');
  const dir = j > 0 ? process.argv[j + 1] : path.join(RAIZ, 'saida', modo);
  const { erros, avisos } = verificar({ modo, dir });
  for (const a of avisos) console.log(`  ⚠ ${a}`);
  for (const e of erros) console.log(`  ✗ ${e}`);
  console.log(erros.length ? `✗ verificação de ${modo}: ${erros.length} erro(s)` : `✓ verificação de ${modo}: sem erros (${avisos.length} aviso(s))`);
  process.exit(erros.length ? 1 : 0);
}
