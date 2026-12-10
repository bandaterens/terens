// Estrada de Shows: a luz percorre a estrada conforme a página desce e cada parada acende quando a
// luz chega nela (o Sideral já começa aceso; o AfroBraz é o último). Cada desenho traz, em cada
// parada, data-l (onde ela fica na estrada, de 0 a 1) e data-t (em que ponto do avanço ela acende):
//   - mapa largo (computador): o avanço é a passagem do mapa pela tela;
//   - faixa (celular): o avanço é a altura da linha de leitura (70% da tela) dentro da faixa;
//   - mapa pequeno da região (celular): acompanha a faixa, cidade por cidade.
// Com movimento reduzido: a estrada inteira e tudo aceso, parado. Sem JS: tudo aceso (CSS).

// Interpolação linear entre os pares [t, l] (ordenados por t).
function interpolar(pares, t) {
  if (!pares.length) return 1;
  if (t <= pares[0][0]) return pares[0][1];
  for (let i = 1; i < pares.length; i++) {
    const [t0, l0] = pares[i - 1];
    const [t1, l1] = pares[i];
    if (t <= t1) return t1 === t0 ? l1 : l0 + ((t - t0) / (t1 - t0)) * (l1 - l0);
  }
  return 1;
}

export function iniciarJornada(secao) {
  const jornada = secao?.querySelector('[data-jornada]');
  if (!jornada) return;
  const parado = matchMedia('(prefers-reduced-motion: reduce)');
  const mapas = Object.fromEntries([...jornada.querySelectorAll('[data-mapa]')].map((svg) => {
    const marcas = [...svg.querySelectorAll('[data-l]')];
    const pares = marcas
      .map((el) => [Number(el.dataset.t), Number(el.dataset.l)])
      .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return [svg.dataset.mapa, { svg, luz: svg.querySelector('.estrada__luz'), marcas, pares }];
  }));
  if (!Object.keys(mapas).length) return;
  jornada.classList.add('jornada--viva');

  const limita = (x) => Math.min(1, Math.max(0, x));
  function acender(mapa, l) {
    if (!mapa) return;
    mapa.luz.style.strokeDashoffset = String(1 - l);
    for (const el of mapa.marcas) el.classList.toggle('acesa', Number(el.dataset.l) <= l + 0.0005);
  }

  function atualizar() {
    const h = innerHeight;
    const { largo, estreito, mini } = mapas;
    if (parado.matches) { Object.values(mapas).forEach((m) => acender(m, 1)); return; }
    if (largo) {
      const r = largo.svg.getBoundingClientRect();
      // Começa quando o topo do mapa passa de 80% da tela; termina quando o fim do mapa chega a 60%.
      const t = r.height ? limita((h * 0.8 - r.top) / (r.height + h * 0.2)) : 1;
      acender(largo, interpolar(largo.pares, t));
    }
    if (estreito) {
      const r = estreito.svg.getBoundingClientRect();
      const t = r.height ? limita((h * 0.7 - r.top) / r.height) : 1;
      const l = interpolar(estreito.pares, t);
      acender(estreito, l);
      if (mini) acender(mini, interpolar(mini.pares, l));
    }
  }

  let quadro = 0;
  const pedir = () => { cancelAnimationFrame(quadro); quadro = requestAnimationFrame(atualizar); };
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  parado.addEventListener?.('change', atualizar);
  atualizar();
}
