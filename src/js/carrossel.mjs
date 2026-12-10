// Book de fotos: rolagem horizontal nativa com encaixe (toque e trackpad), arraste com o mouse,
// setas do teclado, botões anterior/próxima e contador. A janela do centro fica maior.
// Sem JS, continua rolável e cada foto é um link.
export function iniciarCarrossel(raiz) {
  if (!raiz) return;
  const lista = raiz.querySelector('[data-galeria]');
  const controles = raiz.querySelector('[data-carrossel-controles]');
  const contador = raiz.querySelector('[data-carrossel-contador]');
  const itens = [...lista.querySelectorAll('.galeria__item')];
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)');
  const comportamento = () => (reduzir.matches ? 'auto' : 'smooth');
  let centro = 0;

  const marcarCentro = () => {
    const meio = lista.getBoundingClientRect().left + lista.clientWidth / 2;
    let melhor = 0, distancia = Infinity;
    itens.forEach((i, n) => {
      const r = i.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - meio);
      if (d < distancia) { distancia = d; melhor = n; }
    });
    centro = melhor;
    itens.forEach((i, n) => i.classList.toggle('galeria__item--centro', n === melhor));
    if (contador) contador.textContent = `${melhor + 1} / ${itens.length}`;
  };
  const irPara = (n, como = comportamento()) => {
    const alvo = itens[Math.max(0, Math.min(itens.length - 1, n))];
    if (!alvo) return;
    const delta = alvo.getBoundingClientRect().left + alvo.offsetWidth / 2 - (lista.getBoundingClientRect().left + lista.clientWidth / 2);
    lista.scrollBy({ left: delta, behavior: como });
  };

  let quadro = 0;
  lista.addEventListener('scroll', () => { cancelAnimationFrame(quadro); quadro = requestAnimationFrame(marcarCentro); }, { passive: true });
  addEventListener('resize', marcarCentro);
  // Teclado: setas, Home e End na própria lista; foco numa foto a traz para o centro.
  lista.addEventListener('keydown', (e) => {
    const mapa = { ArrowRight: centro + 1, ArrowLeft: centro - 1, Home: 0, End: itens.length - 1 };
    if (!(e.key in mapa)) return;
    e.preventDefault();
    irPara(mapa[e.key]);
    const foco = document.activeElement?.closest('.galeria__item');
    if (foco) itens[Math.max(0, Math.min(itens.length - 1, mapa[e.key]))].querySelector('a').focus({ preventScroll: true });
  });
  lista.addEventListener('focusin', (e) => {
    const item = e.target.closest('.galeria__item');
    if (item) irPara(itens.indexOf(item));
  });
  // Arraste com o mouse (no toque, a rolagem nativa já resolve).
  let arraste = null;
  lista.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    arraste = { x: e.clientX, inicio: lista.scrollLeft, moveu: false };
    lista.dataset.arrastou = 'nao';
  });
  addEventListener('pointermove', (e) => {
    if (!arraste) return;
    const dx = e.clientX - arraste.x;
    if (!arraste.moveu && Math.abs(dx) > 6) { arraste.moveu = true; lista.classList.add('galeria--arrastando'); }
    if (arraste.moveu) lista.scrollLeft = arraste.inicio - dx;
  });
  addEventListener('pointerup', () => {
    if (!arraste) return;
    lista.dataset.arrastou = arraste.moveu ? 'sim' : 'nao';
    lista.classList.remove('galeria--arrastando');
    if (arraste.moveu) irPara(centro);
    arraste = null;
    setTimeout(() => { lista.dataset.arrastou = 'nao'; }, 0);
  });
  lista.addEventListener('dragstart', (e) => e.preventDefault());

  if (controles) {
    controles.hidden = false;
    controles.querySelector('[data-carrossel-anterior]').addEventListener('click', () => irPara(centro - 1));
    controles.querySelector('[data-carrossel-proxima]').addEventListener('click', () => irPara(centro + 1));
  }
  // Começa com vizinhas dos dois lados.
  irPara(Math.min(itens.length - 1, matchMedia('(min-width: 60rem)').matches ? 2 : 1), 'auto');
  marcarCentro();
}
