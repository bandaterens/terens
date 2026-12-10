// Monta a mensagem para o WhatsApp a partir do formulário (nome, data, cidade, detalhes).
// Nada é enviado nem guardado: o link só abre a conversa com o texto pronto para a pessoa conferir.
export function montarMensagem(campos) {
  const { nome = '', data = '', cidade = '', detalhes = '' } = campos;
  let dataBr = '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(data)) { const [a, m, d] = data.split('-'); dataBr = `${d}/${m}/${a}`; }
  const onde = [cidade && `em ${cidade}`, dataBr && `no dia ${dataBr}`].filter(Boolean).join(', ');
  const linhas = [`Olá! ${nome ? `Meu nome é ${nome}. ` : ''}Vi o site da Teréns e queria conversar sobre um show${onde ? ` ${onde}` : ''}.`];
  if (detalhes) linhas.push('', detalhes);
  return linhas.join('\n');
}

export function iniciarPedido(form) {
  if (!form) return;
  const enviar = form.querySelector('[data-pedido-enviar]');
  const erro = form.querySelector('[data-pedido-erro]');
  const numero = form.dataset.whatsapp;
  if (!/^\d{12,13}$/.test(numero)) return;
  const valores = () => Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, String(v).trim()]));
  const atualizar = () => {
    enviar.href = `https://wa.me/${numero}?text=${encodeURIComponent(montarMensagem(valores()))}`;
  };
  form.addEventListener('input', atualizar);
  form.addEventListener('submit', (e) => e.preventDefault());
  enviar.addEventListener('click', (e) => {
    if (!valores().nome) {
      e.preventDefault();
      erro.textContent = 'Escreva seu nome para a banda saber com quem está falando.';
      form.elements.nome.focus();
    } else erro.textContent = '';
  });
  atualizar();
}
