// Menu no celular: sem JS, os links aparecem em linha (quebrando se preciso).
// Com JS, em telas estreitas, viram um painel aberto pelo botão "Menu".
export function iniciarMenu(cabecalho) {
  if (!cabecalho) return;
  const botao = cabecalho.querySelector('[data-menu-botao]');
  const nav = cabecalho.querySelector('#menu-principal');
  if (!botao || !nav) return;
  const estreito = matchMedia('(max-width: 47.99rem)');
  const definir = (aberto) => {
    botao.setAttribute('aria-expanded', String(aberto));
    cabecalho.dataset.menu = aberto ? 'aberto' : 'fechado';
  };
  botao.hidden = false;
  definir(false);
  botao.addEventListener('click', () => definir(botao.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a') && estreito.matches) definir(false); });
  cabecalho.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && botao.getAttribute('aria-expanded') === 'true') { definir(false); botao.focus(); }
  });
  estreito.addEventListener('change', () => definir(false));
}
