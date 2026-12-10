// Seções da página. Cada função recebe o contexto da compilação e devolve
// { id, nav, html } ou null quando não há conteúdo liberado para o modo atual.
// Todo texto passa por html`` (escapado). Nenhuma seção inventa substituto
// para conteúdo omitido: se faltar, a parte some.
import { html } from '../../scripts/lib/html.mjs';

const usaveis = (ctx, lista, onde) => (lista ?? []).filter((i) => ctx.usar(i, `${onde}[${i.id}]`));

export function abertura(ctx) {
  const { site, abertura: a } = ctx.c;
  const chamada = ctx.usar(a.chamada, 'abertura.chamada') ? a.chamada : null;
  const apoio = ctx.usar(a.apoio, 'abertura.apoio') ? a.apoio : null;
  const foto = ctx.usar(a.imagem, 'abertura.imagem')
    ? ctx.imagem(a.imagem, { classe: 'abertura__foto', sizes: '100vw', prioridade: true, celular: a.imagem.midia_celular })
    : null;
  const logo = ctx.logo('abertura__logo');
  const temBanda = ctx.usar(ctx.c.banda.titulo, 'abertura.link-banda');
  return {
    id: 'inicio',
    html: html`<section class="abertura${foto ? ' abertura--com-foto' : ''}" id="inicio" aria-labelledby="titulo-site">
  ${foto && html`<div class="abertura__palco">${ctx.luz(a.imagem.midia, 'abertura__luz')}${foto}${ctx.marcaPendente(a.imagem)}</div>`}
  <div class="abertura__conteudo">
    <h1 id="titulo-site" class="abertura__titulo">${logo ?? html`<span class="abertura__nome">${site.nome.completo}</span>`}</h1>
    <div class="abertura__texto">
      ${chamada && html`<p class="abertura__chamada">${chamada.texto}${ctx.marcaPendente(chamada)}</p>`}
      ${apoio && html`<p class="abertura__apoio">${apoio.texto}${ctx.marcaPendente(apoio)}</p>`}
      <p class="abertura__acoes">
        ${ctx.contatoLiberado && html`<a class="botao botao--principal" href="#contato">Chamar a Teréns pra tocar</a>`}
        ${temBanda && html`<a class="botao botao--secundario" href="#banda">Conhecer a banda</a>`}
      </p>
    </div>
  </div>
</section>`,
  };
}

export function origemDoNome(ctx) {
  const o = ctx.c['origem-do-nome'];
  if (!ctx.usar(o.palavra, 'origem-do-nome.palavra')) return null;
  const defs = usaveis(ctx, o.definicoes, 'origem-do-nome.definicoes');
  const ref = ctx.usar(o.referencia, 'origem-do-nome.referencia') ? o.referencia : null;
  const extra = ctx.usar(o.complemento, 'origem-do-nome.complemento') ? o.complemento : null;
  if (!defs.length) return null;
  return {
    id: 'nome', nav: 'O nome',
    html: html`<section class="secao secao--verbete" id="nome" aria-labelledby="titulo-nome">
  <div class="secao__miolo verbete">
    <h2 id="titulo-nome" class="verbete__palavra">${o.palavra.texto}</h2>
    <p class="verbete__classe">${o.palavra.classe}</p>
    <ol class="verbete__definicoes">${defs.map((d) => html`<li>${d.texto}${ctx.marcaPendente(d)}</li>`)}</ol>
    ${ref && html`<p class="verbete__nota">${ref.texto}</p>`}
    ${extra && html`<p class="verbete__nota">${extra.texto}${ctx.marcaPendente(extra)}</p>`}
  </div>
</section>`,
  };
}

export function ouvir(ctx) {
  const v = ctx.c.videos;
  const lista = usaveis(ctx, v.lista, 'videos.lista');
  if (!lista.length || !ctx.usar(v.titulo, 'videos.titulo')) return null;
  const destaque = ctx.usar(v.destaque, 'videos.destaque') ? v.destaque : null;
  const capa = v.capa && ctx.usar(v.capa, 'videos.capa') ? ctx.decorativa(v.capa.midia, 'player__foto') : null;
  const privacidade = v.privacidade && ctx.usar(v.privacidade, 'videos.privacidade') ? v.privacidade : null;
  const primeiro = lista[0];
  const link = (id) => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
  return {
    id: 'ouvir', nav: 'Ouvir',
    html: html`<section class="secao secao--ouvir" id="ouvir" aria-labelledby="titulo-ouvir">
  <div class="secao__miolo ouvir">
    <h2 id="titulo-ouvir">${v.titulo.texto}</h2>
    <div class="player${capa ? ' player--com-foto' : ''}" data-player>
      ${capa}
      <a class="player__capa" href="${link(primeiro.id)}" data-video="${primeiro.id}" data-titulo="${primeiro.titulo} (${primeiro.artista})" rel="noopener noreferrer" target="_blank">
        <span class="player__icone" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M6 4l14 8-14 8z"/></svg></span>
        <span class="player__rotulo"><span class="player__titulo">${primeiro.titulo}</span> <span class="player__artista">${primeiro.artista}</span></span>
      </a>
    </div>
    <div class="ouvir__lado">
      ${destaque && html`<p class="ouvir__texto">${destaque.texto}</p>`}
      <ol class="faixas" aria-label="Vídeos da Teréns no YouTube">
        ${lista.map((f) => html`<li><a class="faixa" href="${link(f.id)}" data-video="${f.id}" data-titulo="${f.titulo} (${f.artista})" rel="noopener noreferrer" target="_blank"><span class="faixa__titulo">${f.titulo}</span> <span class="faixa__artista">${f.artista}</span>${ctx.marcaPendente(f)}</a></li>`)}
      </ol>
      ${privacidade && html`<p class="ouvir__aviso">${privacidade.texto}</p>`}
    </div>
  </div>
</section>`,
  };
}


// Book "Um milhão de janelas": uma sequência única de fotos em janelas, sem filtros nem legendas
// visíveis (o texto alternativo continua em cada foto). Toque, arraste, teclado e botões.
export function galeria(ctx) {
  const g = ctx.c.galeria;
  if (!ctx.usar(g.titulo, 'galeria.titulo')) return null;
  const fotos = usaveis(ctx, g.fotos, 'galeria.fotos');
  if (!fotos.length) return null;
  return {
    id: 'fotos', nav: 'Fotos',
    html: html`<section class="secao secao--galeria" id="fotos" aria-labelledby="titulo-fotos">
  <div class="secao__miolo galeria__cabeca">
    <h2 id="titulo-fotos">${g.titulo.texto}</h2>
  </div>
  <div class="carrossel" data-carrossel>
    <ul class="galeria" data-galeria tabindex="0" aria-label="Fotos da Teréns (use as setas para navegar)">
      ${fotos.map((f, n) => html`<li class="galeria__item">
        <a class="galeria__link" href="${ctx.maiorArquivo(f.midia)}" data-ampliar aria-label="Ver foto ${n + 1} de ${fotos.length} inteira: ${f.alt}">
          <span class="galeria__janela">${ctx.imagem(f, { classe: 'galeria__img', sizes: '(min-width: 60rem) 24rem, 70vw' })}</span>
        </a>${ctx.marcaPendente(f)}
      </li>`)}
    </ul>
    <div class="carrossel__controles" data-carrossel-controles hidden>
      <button type="button" class="carrossel__botao" data-carrossel-anterior aria-label="Foto anterior">‹</button>
      <p class="carrossel__contador" data-carrossel-contador aria-hidden="true"></p>
      <button type="button" class="carrossel__botao" data-carrossel-proxima aria-label="Próxima foto">›</button>
    </div>
  </div>
  <dialog class="ampliada" aria-label="Foto ampliada" data-ampliada>
    <div class="ampliada__quadro">
      <img class="ampliada__img" alt="" data-ampliada-img>
      <div class="ampliada__controles">
        <button type="button" class="ampliada__botao" data-anterior aria-label="Foto anterior">‹</button>
        <p class="ampliada__legenda" data-ampliada-legenda aria-live="polite"></p>
        <button type="button" class="ampliada__botao" data-proxima aria-label="Próxima foto">›</button>
        <button type="button" class="ampliada__botao ampliada__fechar" data-fechar aria-label="Fechar">✕</button>
      </div>
    </div>
  </dialog>
</section>`,
  };
}

export function banda(ctx) {
  const b = ctx.c.banda;
  const integrantes = usaveis(ctx, b.integrantes, 'banda.integrantes');
  if (!integrantes.length || !ctx.usar(b.titulo, 'banda.titulo')) return null;
  const foto = ctx.usar(b.foto, 'banda.foto') ? b.foto : null;
  return {
    id: 'banda', nav: 'A banda',
    html: html`<section class="secao secao--banda" id="banda" aria-labelledby="titulo-banda">
  <div class="secao__miolo banda">
    <h2 id="titulo-banda">${b.titulo.texto}</h2>
    ${foto && html`<figure class="banda__foto" data-revelar>
      ${ctx.luz(foto.midia, 'banda__luz')}<span class="banda__moldura">${ctx.imagem(foto, { classe: 'banda__img', sizes: '(min-width: 80rem) 60rem, (min-width: 60rem) 75vw, 100vw' })}</span>${ctx.marcaPendente(foto)}
    </figure>`}
    <ul class="integrantes">
      ${integrantes.map((i) => html`<li class="integrante">
        <span class="integrante__nome">${i.nome}</span>
        <span class="integrante__funcao">${i.funcao}</span>
        <a class="integrante__rede" href="https://www.instagram.com/${encodeURIComponent(i.instagram)}/" rel="noopener noreferrer" target="_blank">@${i.instagram}<span class="visualmente-oculto"> no Instagram (abre em nova aba)</span></a>
      </li>`)}
    </ul>
  </div>
</section>`,
  };
}

// Shows: a relação de lugares onde a Teréns já tocou, em composição editorial. Sem formatos,
// durações, valores ou condições (a negociação acontece no contato privado).
export function shows(ctx) {
  const lu = ctx.c.lugares;
  if (!ctx.usar(lu.titulo, 'lugares.titulo')) return null;
  const lugares = usaveis(ctx, lu.lista, 'lugares.lista');
  if (!lugares.length) return null;
  return {
    id: 'shows', nav: lu.nav?.texto ?? 'Shows',
    html: html`<section class="secao secao--shows" id="shows" aria-labelledby="titulo-shows">
  <div class="secao__miolo shows">
    <h2 id="titulo-shows">${lu.titulo.texto}</h2>
    <ul class="palcos">${lugares.map((x) => html`<li class="palcos__lugar">${x.nome}${ctx.marcaPendente(x)}</li>`)}</ul>
  </div>
</section>`,
  };
}

// Contratação: formulário simples que monta a mensagem e abre a conversa no WhatsApp autorizado.
// O número não aparece na interface; só existe no link gerado (e no atributo que o formulário usa).
// Nada é guardado nem enviado automaticamente.
export function contato(ctx) {
  const c = ctx.c.site.contato;
  if (!ctx.contatoLiberado) return null;
  const wa = `https://wa.me/${c.whatsapp}`;
  return {
    id: 'contato', nav: 'Contato',
    html: html`<section class="secao secao--contato" id="contato" aria-labelledby="titulo-contato">
  <div class="secao__miolo contato">
    <h2 id="titulo-contato">Contato para shows</h2>
    <form class="pedido" data-pedido data-whatsapp="${c.whatsapp}" data-saudacao="Olá! Vi o site da Teréns e queria conversar sobre um show." novalidate>
      <label class="campo">Nome <input name="nome" autocomplete="name" required></label>
      <label class="campo">Data <input name="data" type="date"></label>
      <label class="campo">Cidade <input name="cidade" autocomplete="address-level2"></label>
      <label class="campo campo--largo">Detalhes (opcional) <textarea name="detalhes" rows="3"></textarea></label>
      <p class="pedido__erro" data-pedido-erro role="alert"></p>
      <a class="botao botao--principal" href="${wa}" data-pedido-enviar rel="noopener noreferrer" target="_blank">Conversar no WhatsApp<span class="visualmente-oculto"> (abre em nova aba)</span></a>
    </form>
  </div>
</section>`,
  };
}
