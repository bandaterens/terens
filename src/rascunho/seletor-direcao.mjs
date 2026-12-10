// SÓ NO RASCUNHO: troca a direção visual em estudo (atributo data-direcao no <html>).
// A escolha também fica no endereço (?direcao=ac) para abrir direto numa direção.
// Este arquivo nunca é copiado para a prévia nem para a publicação.
const raiz = document.documentElement;
const form = document.querySelector('[data-seletor-direcao]');
const validas = form ? [...form.querySelectorAll('input[name="direcao"]')].map((i) => i.value) : [];

function aplicar(id, atualizarEndereco) {
  if (!validas.includes(id)) return;
  raiz.dataset.direcao = id;
  for (const i of form.querySelectorAll('input[name="direcao"]')) i.checked = i.value === id;
  if (atualizarEndereco) {
    const u = new URL(location.href);
    u.searchParams.set('direcao', id);
    history.replaceState(null, '', u);
  }
}

if (form) {
  aplicar(new URL(location.href).searchParams.get('direcao'), false);
  form.addEventListener('change', (e) => aplicar(e.target.value, true));
}
