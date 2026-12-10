// Por onde já passamos: a estrada se desenha conforme a página desce e cada parada acende quando a
// linha chega nela. O traço liga os pontos na ordem do conteúdo (Sideral Café primeiro) e termina no
// pedido, a próxima parada. Com movimento reduzido: estrada inteira e tudo aceso, parado.
const SVG = 'http://www.w3.org/2000/svg';

export function iniciarJornada(secao) {
  const jornada = secao?.querySelector('[data-jornada]');
  const pontos = jornada ? [...jornada.querySelectorAll('[data-ponto]')] : [];
  if (pontos.length < 2) return;
  const paradas = pontos.map((p) => p.parentElement);
  const parado = matchMedia('(prefers-reduced-motion: reduce)');
  const pontoDoPedido = jornada.querySelector('.parada--pedido [data-ponto]');

  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'jornada__estrada');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const trilho = document.createElementNS(SVG, 'path');
  trilho.setAttribute('class', 'estrada__trilho');
  const luz = document.createElementNS(SVG, 'path');
  luz.setAttribute('class', 'estrada__luz');
  svg.append(trilho, luz);
  jornada.prepend(svg);
  jornada.classList.add('jornada--viva');

  let total = 0;
  let marcos = [];
  let inicioY = 0;
  let fimY = 1;

  const centro = (el, caixa) => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2 - caixa.left, r.top + r.height / 2 - caixa.top];
  };

  // Indice de cada parada dentro da linha (a linha ganha cantos extras nas curvas).
  let indices = [];

  function medir() {
    const caixa = jornada.getBoundingClientRect();
    // No zigue-zague, cada parada ocupa uma coluna: as curvas e a descida até o pedido passam pela
    // borda da coluna, nunca por cima dos nomes (que ficam embaixo dos pontos).
    const meia = paradas[0].getBoundingClientRect().width / 2;
    const zigue = meia * 2 < caixa.width * 0.6;
    const lado = (x) => (x > caixa.width / 2 ? 1 : -1);
    if (pontoDoPedido) {
      const base = pontoDoPedido.parentElement.getBoundingClientRect();
      const [x] = centro(pontos[pontos.length - 2], caixa);
      const alvo = zigue ? x + lado(x) * meia : x;
      pontoDoPedido.style.setProperty('--x', `${alvo - (base.left - caixa.left)}px`);
    }
    const base = pontos.map((p) => centro(p, caixa));
    const pts = [base[0]];
    indices = [0];
    for (let i = 1; i < base.length; i++) {
      const [x0, y0] = base[i - 1];
      const [x1, y1] = base[i];
      if (zigue && Math.abs(y1 - y0) > 4) {
        const borda = Math.abs(x1 - x0) < 4 ? x0 + lado(x0) * meia : x1;
        pts.push([borda, y0], [borda, y1]);
      }
      if (pts.at(-1)[0] !== x1 || pts.at(-1)[1] !== y1) pts.push([x1, y1]);
      indices.push(pts.length - 1);
    }
    svg.setAttribute('viewBox', `0 0 ${caixa.width} ${caixa.height}`);
    const d = `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')}`;
    trilho.setAttribute('d', d);
    luz.setAttribute('d', d);
    const acumulado = [0];
    for (let i = 1; i < pts.length; i++) acumulado.push(acumulado[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    marcos = indices.map((k) => acumulado[k]);
    total = acumulado.at(-1);
    inicioY = pts[0][1];
    fimY = pts.at(-1)[1];
    luz.style.strokeDasharray = `${total} ${total}`;
    atualizar();
  }

  function atualizar() {
    let p = 1;
    if (!parado.matches) {
      // A ponta da estrada acompanha uma linha a 70% da altura da tela.
      const topo = jornada.getBoundingClientRect().top;
      p = Math.min(1, Math.max(0, (innerHeight * 0.7 - topo - inicioY) / Math.max(1, fimY - inicioY)));
    }
    const feito = p * total;
    luz.style.strokeDashoffset = `${total - feito}`;
    paradas.forEach((el, i) => el.classList.toggle('parada--acesa', marcos[i] <= feito + 1));
  }

  let quadro = 0;
  const pedir = (f) => () => { cancelAnimationFrame(quadro); quadro = requestAnimationFrame(f); };
  addEventListener('scroll', pedir(atualizar), { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(pedir(medir)).observe(jornada);
  else addEventListener('resize', pedir(medir));
  parado.addEventListener?.('change', medir);
  document.fonts?.ready.then(medir);
  medir();
}
