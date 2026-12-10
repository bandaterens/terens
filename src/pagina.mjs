// Moldura da página: <head>, cabeçalho com skip link e navegação, <main> e rodapé.
import { html, jsonEmScript, urlSegura } from '../scripts/lib/html.mjs';
import * as S from './secoes/secoes.mjs';

// Missão artística (10/12/2026): abertura → Música → Fotos → Banda → Shows (com o pedido).
export const ORDEM_SECOES = [S.abertura, S.ouvir, S.galeria, S.banda, S.shows];

export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  'frame-src https://www.youtube-nocookie.com',
  "connect-src 'none'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

function dadosEstruturados(ctx, url) {
  const { site } = ctx.c;
  const membros = ctx.c.banda.integrantes.filter((i) => ctx.usar(i, `jsonld.integrantes[${i.id}]`));
  const redes = site.redes.filter((r) => ctx.usar(r, `jsonld.redes[${r.id}]`));
  const obj = {
    '@context': 'https://schema.org',
    '@type': 'MusicGroup',
    name: site.nome.completo,
    alternateName: site.nome.curto,
    ...(url && { url }),
    ...(ctx.usar(site.inicio, 'jsonld.inicio') && { foundingDate: String(site.inicio.ano) }),
    ...(ctx.usar(site.cidade, 'jsonld.cidade') && { foundingLocation: { '@type': 'Place', name: `${site.cidade.texto}, Brasil` } }),
    ...(ctx.usar(site.generos, 'jsonld.generos') && { genre: site.generos.lista }),
    ...(redes.length && { sameAs: redes.map((r) => r.url) }),
    ...(membros.length && { member: membros.map((m) => ({ '@type': 'Person', name: m.nome })) }),
  };
  // Telefone só com aprovação específica (T02 §7).
  // T04 final: o telefone nunca entra nos dados estruturados (nem em metadados ou Open Graph).
  return obj;
}

export function montarPagina(ctx) {
  const { site } = ctx.c;
  const secoes = ORDEM_SECOES.map((f) => f(ctx)).filter(Boolean);
  const url = ctx.usar(site.endereco, 'site.endereco') ? urlSegura(site.endereco.url) : null;
  const titulo = site.titulo.texto;
  const descricao = ctx.usar(site.descricao, 'site.descricao') ? site.descricao.texto : null;
  const icone = ctx.arquivoMarca('principal');
  // Prévia de compartilhamento (WhatsApp, Instagram, X…): só com endereço aprovado, sempre em URL completa.
  const imagemPrevia = url ? new URL('estaticos/compartilhar.jpg', url).href : null;
  const altPrevia = 'TERÉNS em amarelo sobre grafite, com uma luz amarela';
  const redes = site.redes.filter((r) => ctx.usar(r, `rodape.redes[${r.id}]`));
  const creditos = ctx.creditosUsados();
  const indexar = ctx.modo === 'publicacao';
  return html`<!DOCTYPE html>
<html lang="${site.idioma}"${ctx.direcao ? html` data-direcao="${ctx.direcao.atual}"` : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
${!indexar && html`<meta name="robots" content="noindex, nofollow">
`}<title>${titulo}</title>
${descricao && html`<meta name="description" content="${descricao}">
`}<meta name="theme-color" content="#353938">
${url && html`<link rel="canonical" href="${url}">
<meta property="og:url" content="${url}">
`}<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${titulo}">
${descricao && html`<meta property="og:description" content="${descricao}">
`}${imagemPrevia && html`<meta property="og:image" content="${imagemPrevia}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${altPrevia}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${titulo}">
${descricao && html`<meta name="twitter:description" content="${descricao}">
`}<meta name="twitter:image" content="${imagemPrevia}">
<meta name="twitter:image:alt" content="${altPrevia}">
`}<link rel="icon" type="image/png" sizes="32x32" href="estaticos/icone-32.png">
<link rel="apple-touch-icon" sizes="180x180" href="estaticos/icone-180.png">
${icone && html`<link rel="icon" href="${icone}" type="image/svg+xml">
`}<link rel="preload" href="fontes/archivo/archivo-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fontes/bebas-neue/bebas-neue-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/site.css?v=${ctx.versaoCss}">
${(ctx.direcao?.lista ?? []).map((id) => html`<link rel="stylesheet" href="css/direcao-${id}.css?v=${ctx.direcao.versao}">
`)}${ctx.direcao?.seletor && html`<link rel="stylesheet" href="rascunho/seletor-direcao.css">
<script type="module" src="rascunho/seletor-direcao.mjs"></script>
`}<script type="module" src="js/main.mjs?v=${ctx.versaoJs}"></script>
<script type="application/ld+json">${jsonEmScript(dadosEstruturados(ctx, url))}</script>
</head>
<body${ctx.modo === 'rascunho' ? html` class="rascunho"` : ''}>
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
<div class="luz" aria-hidden="true"></div>
${ctx.direcao?.seletor && html`<form class="seletor-direcao" data-seletor-direcao aria-label="Estudo visual (só no rascunho)">
  <fieldset>
    <legend>Estudo</legend>
    ${ctx.direcao.lista.map((id) => html`<label><input type="radio" name="direcao" value="${id}"${id === ctx.direcao.atual ? html` checked` : ''}> ${ctx.direcao.nomes[id] ?? id}</label>`)}
  </fieldset>
</form>
`}<header class="cabecalho" data-cabecalho>
  <a class="cabecalho__marca" href="#inicio">${ctx.logo('cabecalho__logo', 'Teréns, voltar ao início') ?? html`<span class="cabecalho__nome">${site.nome.curto}<span class="visualmente-oculto">, voltar ao início</span></span>`}</a>
  <nav class="navegacao" id="menu-principal" aria-label="Seções">
    <ul class="navegacao__lista">
      ${secoes.filter((s) => s.nav).map((s) => html`<li><a class="navegacao__link" href="#${s.id}">${s.nav}</a></li>`)}
    </ul>
  </nav>
</header>
<main id="conteudo" tabindex="-1">
${secoes.map((s) => html`${s.html}
`)}</main>
<footer class="rodape">
  ${redes.length > 0 && html`<nav class="rodape__redes" aria-label="Redes da banda">
    <ul>${redes.map((r) => html`<li><a href="${urlSegura(r.url)}" rel="noopener noreferrer" target="_blank">${r.rotulo}<span class="visualmente-oculto"> (abre em nova aba)</span></a></li>`)}</ul>
  </nav>`}
  ${creditos.length > 0 && html`<p class="rodape__creditos">Fotos: ${creditos.join('; ')}.</p>`}
</footer>
</body>
</html>
`;
}
