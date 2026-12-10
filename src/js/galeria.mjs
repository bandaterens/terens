// Foto ampliada em <dialog>: mostra a foto inteira (sem corte). Sem JS, cada janela é um link
// para a versão grande. Sem legendas classificatórias: só a posição ("3 de 22") e o texto alternativo.
export function iniciarGaleria(lista) {
  if (!lista) return;
  const itens = [...lista.querySelectorAll('.galeria__item')];
  const dialogo = document.querySelector('[data-ampliada]');
  const img = dialogo?.querySelector('[data-ampliada-img]');
  const legenda = dialogo?.querySelector('[data-ampliada-legenda]');
  let atual = 0;
  if (!dialogo?.showModal) return;

  function mostrar(n) {
    atual = (n + itens.length) % itens.length;
    const item = itens[atual];
    img.src = item.querySelector('a').getAttribute('href');
    img.alt = item.querySelector('img').alt;
    legenda.textContent = `${atual + 1} de ${itens.length}`;
  }
  lista.addEventListener('click', (e) => {
    const link = e.target.closest('[data-ampliar]');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (lista.dataset.arrastou === 'sim') return; // fim de um arraste com o mouse, não um clique
    mostrar(itens.indexOf(link.closest('.galeria__item')));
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
  // Ao fechar, a janela da foto vista vai para o centro do book.
  dialogo.addEventListener('close', () => {
    itens[atual]?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'auto' });
    itens[atual]?.querySelector('a')?.focus({ preventScroll: true });
  });
  let x0 = 0;
  dialogo.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  dialogo.addEventListener('touchend', (e) => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) mostrar(atual + (d < 0 ? 1 : -1)); });
}
