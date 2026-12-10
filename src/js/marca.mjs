// Um logotipo por vez: enquanto o logotipo grande da abertura está à vista, o do cabeçalho
// fica oculto; ele aparece quando a abertura sai da tela. Sem JS, os dois ficam visíveis.
export function iniciarMarca(cabecalho, marcaAbertura) {
  if (!cabecalho || !marcaAbertura || !('IntersectionObserver' in window)) return;
  const altura = () => cabecalho.offsetHeight;
  new IntersectionObserver(([e]) => cabecalho.classList.toggle('cabecalho--sem-marca', e.isIntersecting), {
    rootMargin: `-${altura()}px 0px 0px 0px`,
  }).observe(marcaAbertura);
}
