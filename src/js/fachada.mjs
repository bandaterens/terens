// Fotos como janelas de um prédio à noite. Cada janela acende quando entra na tela (sem JS, ou com
// movimento reduzido, todas já estão acesas). A fachada rola para o lado: dedo, trackpad, arraste
// com o mouse, setas do teclado e dois botões discretos. A luz da seção é a da janela do centro.
import { definirLuz } from './luz.mjs';

export function iniciarFachada(secao) {
  const fachada = secao?.querySelector('[data-fachada]');
  if (!fachada) return;
  const janelas = [...fachada.querySelectorAll('.janela')];
  for (const j of janelas) j.style.setProperty('--cor', j.dataset.luz); // cor da luz que sai da janela
  const parado = matchMedia('(prefers-reduced-motion: reduce)');
  const como = () => (parado.matches ? 'auto' : 'smooth');

  // Acender ao entrar na tela.
  if ('IntersectionObserver' in window && !parado.matches) {
    secao.classList.add('fachada-noturna');
    const olho = new IntersectionObserver((entradas) => {
      // As que entram juntas acendem uma depois da outra, da esquerda para a direita.
      const novas = entradas.filter((e) => e.isIntersecting).map((e) => e.target)
        .sort((x, y) => x.getBoundingClientRect().left - y.getBoundingClientRect().left);
      novas.forEach((j, i) => {
        j.style.setProperty('--atraso', `${Math.min(i, 8) * 0.16}s`);
        j.classList.add('janela--acesa');
        olho.unobserve(j);
      });
    }, { threshold: 0.3 });
    for (const j of janelas) olho.observe(j);
  }

  // Luz da janela mais perto do centro da tela.
  const luzDoCentro = () => {
    const meio = innerWidth / 2;
    let melhor = null;
    let menor = Infinity;
    for (const j of janelas) {
      const r = j.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - meio);
      if (d < menor) { menor = d; melhor = j; }
    }
    if (melhor) definirLuz(secao, melhor.dataset.luz);
  };
  let quadro = 0;
  const aoRolar = () => { cancelAnimationFrame(quadro); quadro = requestAnimationFrame(luzDoCentro); };
  fachada.addEventListener('scroll', aoRolar, { passive: true });
  addEventListener('resize', aoRolar);
  luzDoCentro();

  const passo = () => Math.max(240, fachada.clientWidth * 0.7);
  fachada.addEventListener('keydown', (e) => {
    const mapa = { ArrowRight: passo(), ArrowLeft: -passo() };
    if (e.key in mapa) { e.preventDefault(); fachada.scrollBy({ left: mapa[e.key], behavior: como() }); }
    if (e.key === 'Home') { e.preventDefault(); fachada.scrollTo({ left: 0, behavior: como() }); }
    if (e.key === 'End') { e.preventDefault(); fachada.scrollTo({ left: fachada.scrollWidth, behavior: como() }); }
  });

  // Arrastar com o mouse (no toque, a rolagem nativa já resolve).
  let arraste = null;
  fachada.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    arraste = { x: e.clientX, inicio: fachada.scrollLeft, moveu: false };
    fachada.dataset.arrastou = 'nao';
  });
  addEventListener('pointermove', (e) => {
    if (!arraste) return;
    const dx = e.clientX - arraste.x;
    if (!arraste.moveu && Math.abs(dx) > 6) { arraste.moveu = true; fachada.classList.add('fachada--arrastando'); }
    if (arraste.moveu) fachada.scrollLeft = arraste.inicio - dx;
  });
  addEventListener('pointerup', () => {
    if (!arraste) return;
    fachada.dataset.arrastou = arraste.moveu ? 'sim' : 'nao';
    fachada.classList.remove('fachada--arrastando');
    arraste = null;
    setTimeout(() => { fachada.dataset.arrastou = 'nao'; }, 0);
  });
  fachada.addEventListener('dragstart', (e) => e.preventDefault());

  const controles = secao.querySelector('[data-fachada-controles]');
  if (controles) {
    controles.hidden = false;
    controles.querySelector('[data-fachada-anterior]').addEventListener('click', () => fachada.scrollBy({ left: -passo(), behavior: como() }));
    controles.querySelector('[data-fachada-proxima]').addEventListener('click', () => fachada.scrollBy({ left: passo(), behavior: como() }));
  }
}
