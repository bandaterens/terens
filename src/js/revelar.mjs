// Revelação ao entrar na tela: marca [data-revelar] (um contêiner sem recorte) com data-revelado. Só a direção A+C usa
// o efeito (no CSS). Sem JS, ou com movimento reduzido, nada fica escondido.
export function iniciarRevelar() {
  const alvos = document.querySelectorAll('[data-revelar]');
  if (!alvos.length || !('IntersectionObserver' in window)) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const obs = new IntersectionObserver((entradas) => {
    for (const e of entradas) if (e.isIntersecting) { e.target.dataset.revelado = ''; obs.unobserve(e.target); }
  }, { threshold: 0.25 });
  for (const a of alvos) obs.observe(a);
  document.documentElement.classList.add('revelar-ativo');
}
