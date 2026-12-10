// Player leve: sem JS, os links levam ao YouTube. Com JS, o vídeo escolhido é
// carregado no youtube-nocookie apenas depois do clique (nenhum terceiro antes disso).
const ID_VALIDO = /^[A-Za-z0-9_-]{11}$/;

export function iniciarPlayer(player) {
  if (!player) return;
  const links = [...document.querySelectorAll('[data-video]')];
  const faixas = links.filter((a) => a.classList.contains('faixa'));

  function tocar(id, titulo) {
    if (!ID_VALIDO.test(id)) return;
    const quadro = document.createElement('iframe');
    quadro.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
    quadro.title = titulo;
    quadro.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    quadro.allowFullscreen = true;
    quadro.referrerPolicy = 'strict-origin-when-cross-origin';
    player.replaceChildren(quadro);
    for (const f of faixas) f.setAttribute('aria-current', String(f.dataset.video === id));
  }

  for (const a of links) {
    a.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return; // respeita "abrir em nova aba"
      e.preventDefault();
      tocar(a.dataset.video, a.dataset.titulo);
      player.scrollIntoView({ block: 'nearest' });
    });
  }
}
