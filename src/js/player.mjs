// Player próprio (padrão da página solo, com o vídeo oficial do YouTube): a capa é uma foto da
// banda e o botão "Ouvir". Nada toca sozinho: o vídeo só é carregado (youtube-nocookie) e só toca
// com som depois do clique. O "Ouvir" da abertura desce até o player e já começa. Sem JS, os links
// levam ao YouTube.
const ID_VALIDO = /^[A-Za-z0-9_-]{11}$/;

export function iniciarPlayer(player) {
  if (!player) return;
  const links = [...document.querySelectorAll('[data-video]')];
  const principal = player.querySelector('[data-video]');
  const faixas = links.filter((a) => a.classList.contains('faixa'));
  const titulo = document.querySelector('[data-player-titulo]');
  const artista = document.querySelector('[data-player-artista]');

  function tocar(a) {
    const id = a.dataset.video;
    if (!ID_VALIDO.test(id)) return;
    const quadro = document.createElement('iframe');
    quadro.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
    quadro.title = a.dataset.titulo;
    quadro.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    quadro.allowFullscreen = true;
    quadro.referrerPolicy = 'strict-origin-when-cross-origin';
    player.replaceChildren(quadro);
    player.dataset.estado = 'tocando';
    if (titulo) titulo.textContent = a.dataset.titulo;
    if (artista) artista.textContent = a.dataset.artista ?? '';
    for (const f of faixas) f.setAttribute('aria-current', String(f.dataset.video === id));
  }

  for (const a of links) {
    a.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return; // respeita "abrir em nova aba"
      e.preventDefault();
      tocar(a);
      player.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  }
  for (const a of document.querySelectorAll('[data-ouvir]')) {
    a.addEventListener('click', () => { if (principal && !player.querySelector('iframe')) tocar(principal); });
  }
}
