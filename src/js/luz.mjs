// Luz de palco (padrão da página solo): uma camada fixa atrás de tudo (.luz) cuja cor acompanha a
// seção que ocupa mais tela. Cada seção traz a cor da foto que está nela (data-luz); na fachada,
// a cor muda com a janela do centro. O menu marca a seção atual (aria-current).
const vistas = new Map();
const raiz = document.documentElement;
let atual = null;
let links = [];

const cor = (s) => s.dataset.luzAgora || s.dataset.luz;

function aplicar() {
  let melhor = null;
  let maior = 0;
  vistas.forEach((altura, s) => { if (altura > maior) { maior = altura; melhor = s; } });
  if (!melhor) return;
  atual = melhor;
  raiz.style.setProperty('--luz', cor(melhor));
  for (const a of links) {
    if (a.getAttribute('href') === `#${melhor.id}`) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  }
}

// Usada pela fachada: troca a cor da seção e, se ela estiver em cena, a luz da página.
export function definirLuz(secao, valor) {
  if (!secao || !/^#[0-9a-f]{6}$/i.test(valor ?? '')) return;
  secao.dataset.luzAgora = valor;
  if (secao === atual) raiz.style.setProperty('--luz', valor);
}

export function iniciarLuz() {
  const secoes = [...document.querySelectorAll('section[data-luz]')];
  links = [...document.querySelectorAll('.navegacao__link')];
  if (!secoes.length || !('IntersectionObserver' in window)) return;
  const limiares = Array.from({ length: 11 }, (_, i) => i / 10);
  const olho = new IntersectionObserver((entradas) => {
    for (const e of entradas) vistas.set(e.target, e.isIntersecting ? e.intersectionRect.height : 0);
    aplicar();
  }, { threshold: limiares });
  for (const s of secoes) olho.observe(s);
}
