// Foto inteira em <dialog> (sem corte, sem texto à vista). Sem JS, cada janela é um link para a
// versão grande. Setas e Esc no computador; arrastar para o lado no celular. A posição ("Foto 3 de 30")
// só é anunciada a leitores de tela.
export function iniciarGaleria(secao) {
  const fachada = secao?.querySelector('[data-fachada]');
  const dialogo = secao?.querySelector('[data-ampliada]');
  if (!fachada || !dialogo?.showModal) return;
  const links = [...fachada.querySelectorAll('[data-ampliar]')].sort((a, b) => a.dataset.n - b.dataset.n);
  const img = dialogo.querySelector('[data-ampliada-img]');
  const posicao = dialogo.querySelector('[data-ampliada-posicao]');
  let atual = 0;

  function mostrar(n) {
    atual = (n + links.length) % links.length;
    img.src = links[atual].getAttribute('href');
    img.alt = links[atual].querySelector('img').alt;
    posicao.textContent = `Foto ${atual + 1} de ${links.length}`;
  }
  fachada.addEventListener('click', (e) => {
    const link = e.target.closest('[data-ampliar]');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (fachada.dataset.arrastou === 'sim') return; // fim de um arraste, não um clique
    mostrar(links.indexOf(link));
    dialogo.showModal();
  });
  dialogo.querySelector('[data-fechar]').addEventListener('click', () => dialogo.close());
  dialogo.querySelector('[data-anterior]').addEventListener('click', () => mostrar(atual - 1));
  dialogo.querySelector('[data-proxima]').addEventListener('click', () => mostrar(atual + 1));
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });
  dialogo.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') mostrar(atual - 1);
    if (e.key === 'ArrowRight') mostrar(atual + 1);
  });
  dialogo.addEventListener('close', () => {
    links[atual]?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'auto' });
    links[atual]?.focus({ preventScroll: true });
  });
  let x0 = 0;
  dialogo.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  dialogo.addEventListener('touchend', (e) => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) mostrar(atual + (d < 0 ? 1 : -1)); });
}
