// Seções da página, na ordem da missão artística (10/12/2026): abertura, Música, Fotos, Banda,
// Shows (com o pedido). Cada função recebe o contexto da compilação e devolve { id, nav, html }
// ou null quando não há conteúdo liberado. Todo texto passa por html`` (escapado). Nenhuma seção
// inventa texto: os rótulos são as palavras do menu e o resto vem de conteudo/*.json.
// data-luz: cor da luz de palco da seção (vem da foto que está nela; sem foto, o amarelo da Teréns).
import { html } from '../../scripts/lib/html.mjs';
import { cartografia, etapasDoPercurso } from './cartografia.mjs';

const usaveis = (ctx, lista, onde) => (lista ?? []).filter((i) => ctx.usar(i, `${onde}[${i.id}]`));
const AMARELO = '#FDEC00';

// Abertura sem foto: o nome no centro, sobre grafite com granulação e uma luz amarela que passeia.
export function abertura(ctx) {
  const { site } = ctx.c;
  const logo = ctx.logo('abertura__logo');
  const temMusica = ctx.usar(ctx.c.videos.titulo, 'abertura.ouvir');
  return {
    id: 'inicio',
    html: html`<section class="abertura" id="inicio" data-luz="${AMARELO}" aria-labelledby="titulo-site">
  <div class="abertura__luz" aria-hidden="true"></div>
  <h1 id="titulo-site" class="abertura__titulo">${logo ?? html`<span class="abertura__nome">${site.nome.curto}</span>`}</h1>
  <p class="abertura__acoes">
    ${temMusica && html`<a class="botao" href="#musica" data-ouvir>Ouvir</a>`}
    ${ctx.contatoLiberado && html`<a class="botao botao--linha" href="#pedido">Chamar para tocar</a>`}
  </p>
</section>`,
  };
}

// Música: "Aqui (um milhão de janelas)" grande, no player próprio. O vídeo só carrega (e só toca)
// quando a pessoa aperta "Ouvir". Os outros vídeos oficiais ficam numa lista discreta.
export function ouvir(ctx) {
  const v = ctx.c.videos;
  const lista = usaveis(ctx, v.lista, 'videos.lista');
  if (!lista.length || !ctx.usar(v.titulo, 'videos.titulo')) return null;
  const creditos = ctx.usar(v.destaque, 'videos.destaque') ? v.destaque : null;
  const temCapa = v.capa && ctx.usar(v.capa, 'videos.capa');
  const capa = temCapa ? ctx.decorativa(v.capa.midia, 'player__capa') : null;
  const [primeiro, ...outros] = lista;
  const link = (id) => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
  const artista = (f) => (f.tipo === 'autoral' ? '' : f.artista);
  return {
    id: 'musica', nav: 'Música',
    html: html`<section class="secao secao--musica" id="musica" data-luz="${temCapa ? ctx.corLuz(v.capa.midia) : AMARELO}" aria-labelledby="titulo-musica">
  <div class="secao__miolo musica">
    <h2 class="rotulo" id="titulo-musica">${v.titulo.texto}</h2>
    <p class="musica__faixa"><span class="musica__titulo" data-player-titulo>${primeiro.titulo}</span><span class="musica__artista" data-player-artista>${artista(primeiro)}</span></p>
    <div class="player" data-player>
      ${capa}
      <a class="botao player__ouvir" href="${link(primeiro.id)}" data-video="${primeiro.id}" data-titulo="${primeiro.titulo}" data-artista="${artista(primeiro)}" rel="noopener noreferrer" target="_blank">Ouvir<span class="visualmente-oculto"> ${primeiro.titulo}</span></a>
    </div>
    ${creditos && html`<p class="musica__creditos">${creditos.texto}</p>`}
    ${outros.length > 0 && html`<ol class="faixas" aria-label="Outros vídeos da Teréns">
      ${outros.map((f) => html`<li><a class="faixa" href="${link(f.id)}" data-video="${f.id}" data-titulo="${f.titulo}" data-artista="${artista(f)}" rel="noopener noreferrer" target="_blank"><span class="faixa__titulo">${f.titulo}</span> <span class="faixa__artista">${f.artista}</span></a></li>`)}
    </ol>`}
  </div>
</section>`,
  };
}

// Fotos: fachada de um prédio à noite. Cada foto é uma janela com moldura, na proporção e no
// enquadramento originais; acende quando entra na tela. Dois andares, arrastáveis para o lado.
// Nenhum texto à vista (o título é só para leitores de tela).
export function galeria(ctx) {
  const g = ctx.c.galeria;
  if (!ctx.usar(g.titulo, 'galeria.titulo')) return null;
  const fotos = usaveis(ctx, g.fotos, 'galeria.fotos');
  if (!fotos.length) return null;
  // Distribui as janelas nos dois andares equilibrando a largura de cada um (na ordem do conteúdo).
  const andares = [[], []];
  const largura = [0, 0];
  fotos.forEach((f, n) => {
    const d = ctx.dimensoes(f.midia);
    const a = largura[0] <= largura[1] ? 0 : 1;
    andares[a].push({ f, n });
    largura[a] += d.largura / d.altura;
  });
  // Largura da janela pela orientação da foto; a altura segue a proporção de cada uma (fachada, não fileira).
  const forma = (id) => { const d = ctx.dimensoes(id); const r = d.largura / d.altura; return r < 0.7 ? 'retrato' : r < 1.15 ? 'quadrada' : 'paisagem'; };
  const janela = ({ f, n }) => html`<li class="janela janela--${forma(f.midia)}" data-luz="${ctx.corLuz(f.midia)}">
        <a class="janela__link" href="${ctx.maiorArquivo(f.midia)}" data-ampliar data-n="${n}" aria-label="Ver foto inteira: ${f.alt}">${ctx.imagem(f, { classe: 'janela__img', sizes: '(min-width: 60rem) 17rem, 12rem' })}</a>
      </li>`;
  return {
    id: 'fotos', nav: 'Registros',
    html: html`<section class="secao secao--fotos" id="fotos" data-luz="${ctx.corLuz(fotos[0].midia)}" aria-labelledby="titulo-fotos">
  <div class="secao__miolo"><h2 class="rotulo" id="titulo-fotos">${g.titulo.texto}</h2></div>
  <div class="fachada" data-fachada tabindex="0" aria-label="Fotos da Teréns: arraste para o lado ou use as setas">
    ${andares.map((a) => html`<ul class="fachada__andar">
      ${a.map(janela)}
    </ul>`)}
  </div>
  <div class="fachada__controles" data-fachada-controles hidden>
    <button type="button" class="botao-redondo" data-fachada-anterior aria-label="Fotos anteriores">‹</button>
    <button type="button" class="botao-redondo" data-fachada-proxima aria-label="Próximas fotos">›</button>
  </div>
  <dialog class="ampliada" aria-label="Foto inteira" data-ampliada>
    <img class="ampliada__img" alt="" data-ampliada-img>
    <p class="visualmente-oculto" data-ampliada-posicao aria-live="polite"></p>
    <div class="ampliada__controles">
      <button type="button" class="botao-redondo" data-anterior aria-label="Foto anterior">‹</button>
      <button type="button" class="botao-redondo" data-proxima aria-label="Próxima foto">›</button>
      <button type="button" class="botao-redondo ampliada__fechar" data-fechar aria-label="Fechar">✕</button>
    </div>
  </dialog>
</section>`,
  };
}

// Banda: a foto dos cinco, sem legenda; abaixo, nomes e instrumentos.
export function banda(ctx) {
  const b = ctx.c.banda;
  const integrantes = usaveis(ctx, b.integrantes, 'banda.integrantes');
  if (!integrantes.length || !ctx.usar(b.titulo, 'banda.titulo')) return null;
  const foto = ctx.usar(b.foto, 'banda.foto') ? b.foto : null;
  return {
    id: 'banda', nav: 'Banda',
    html: html`<section class="secao secao--banda" id="banda" data-luz="${foto ? ctx.corLuz(foto.midia) : AMARELO}" aria-labelledby="titulo-banda">
  <div class="secao__miolo banda">
    <h2 class="rotulo" id="titulo-banda">${b.titulo.texto}</h2>
    ${foto && html`<div class="banda__foto">${ctx.imagem(foto, { classe: 'banda__img', sizes: '(min-width: 60rem) 52rem, 100vw' })}</div>`}
    <ul class="integrantes">
      ${integrantes.map((i) => html`<li class="integrante"><span class="integrante__nome">${i.nome}</span> <span class="integrante__funcao">${i.funcao}</span></li>`)}
    </ul>
  </div>
</section>`,
  };
}

// Shows: a Estrada de Shows (cartografia.mjs) e, depois dela, o pedido. A estrada é desenhada em SVG
// (só decoração, escondida dos leitores de tela); o percurso de verdade é a lista por cidade, lida
// pelos leitores de tela. O pedido não é uma parada: vem depois da jornada. O botão abre o WhatsApp
// com a mensagem pronta; nada é guardado nem enviado sozinho. O número não aparece na tela.
export function shows(ctx) {
  const lu = ctx.c.lugares;
  const cidades = usaveis(ctx, lu.cidades, 'lugares.cidades');
  const lugares = ctx.usar(lu.titulo, 'lugares.titulo') ? usaveis(ctx, lu.lista, 'lugares.lista') : [];
  const etapas = etapasDoPercurso(lugares, cidades);
  const retorno = ctx.usar(lu.retorno, 'lugares.retorno') ? lu.retorno.texto : null;
  const mapa = cartografia(etapas, { retorno });
  const c = ctx.c.site.contato;
  if (!mapa && !ctx.contatoLiberado) return null;
  return {
    id: 'shows', nav: 'Shows',
    html: html`<section class="secao secao--shows" id="shows" data-luz="${AMARELO}" aria-labelledby="titulo-shows">
  <div class="secao__miolo shows"><h2 class="rotulo" id="titulo-shows">${lu.titulo.texto}</h2></div>
  ${mapa && html`<div class="jornada" data-jornada>
    ${mapa.largo}
    ${mapa.mini}
    ${mapa.estreito}
    <ol class="percurso visualmente-oculto">${etapas.map((e) => html`<li class="percurso__etapa" data-cidade="${e.cidade.id}"><h3 class="percurso__cidade">${e.retorno && retorno && `${retorno} `}${e.cidade.nome}, ${e.cidade.uf}</h3><ol>${e.paradas.map((p) => html`<li class="percurso__parada" data-id="${p.id}">${p.nome}</li>`)}</ol></li>`)}</ol>
  </div>`}
  ${ctx.contatoLiberado && html`<div class="secao__miolo shows__pedido"><form class="painel pedido" id="pedido" data-pedido data-whatsapp="${c.whatsapp}" novalidate>
      <label class="campo">Nome <input name="nome" autocomplete="name" required></label>
      <label class="campo">Data <input name="data" type="date"></label>
      <label class="campo">Cidade <input name="cidade" autocomplete="address-level2"></label>
      <label class="campo campo--largo">Detalhes (opcional) <textarea name="detalhes" rows="3"></textarea></label>
      <p class="pedido__erro" data-pedido-erro role="alert"></p>
      <a class="botao pedido__enviar" href="https://wa.me/${c.whatsapp}" data-pedido-enviar rel="noopener noreferrer" target="_blank">Chamar para tocar<span class="visualmente-oculto"> (abre o WhatsApp em nova aba)</span></a>
    </form></div>`}
</section>`,
  };
}
