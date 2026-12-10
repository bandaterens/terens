// Utilidades comuns dos testes de interface.
export const PREVIA = 'http://127.0.0.1:4173/';
export const RASCUNHO = 'http://127.0.0.1:4174/';

// Bloqueia qualquer acesso externo (YouTube, WhatsApp, redes): os testes nunca
// enviam mensagens nem carregam terceiros. Registra erros de console e de página.
export async function prepararPagina(page) {
  const erros = [];
  const externos = [];
  page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
  page.on('pageerror', (e) => erros.push(String(e)));
  await page.route((url) => !['127.0.0.1'].includes(url.hostname), (route) => { externos.push(route.request().url()); return route.abort(); });
  return { erros, externos };
}
