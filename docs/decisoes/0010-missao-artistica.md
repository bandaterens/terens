# 0010 · Missão artística: página limpa, fotos liberadas, visualização sem chave

**Situação:** aplicada em 10/12/2026.

**Contexto.** A missão artística (substitui as instruções visuais anteriores) pediu uma página no nível
da página solo de referência: luz que muda de cor por seção, menu fino translúcido, painéis de vidro,
player próprio, fachada de fotos como janelas e pedido de show pelo WhatsApp, sem nenhuma marca interna.

**Decisões.**
- **Fotos liberadas.** Wallancy Raniery liberou todas as fotos para publicação (10/12/2026). O registro
  está em `midia/acervo.local.csv` (`autorizacao=concedida`, observação datada). Foram retiradas só as
  duplicadas (sessão do grupo f14–f23 → fica f20; f30 → f33; f39 → f38). Os logotipos seguem pendentes:
  a aprovação do SVG oficial não foi dada; a abertura usa o nome composto na fonte do título.
- **Créditos.** A trava "autorização exige crédito público" saiu: o rodapé mostra só créditos
  confirmados, e nada aparece quando não há crédito confirmado.
- **Nenhuma marca na tela.** Sem faixa de rascunho, sem "pendente", sem contadores. O `noindex` continua
  fora da publicação, e a publicação continua recusando pendências.
- **Tipografia.** Duas fontes locais woff2 com OFL: Bebas Neue (TERÉNS e títulos) e Archivo (todo o resto).
  Quatro tamanhos (`--t1`…`--t4`) mais o do logotipo.
- **Estrutura.** Menu (Música, Fotos, Banda, Shows), abertura sem foto, música, fachada de fotos, banda,
  shows com o pedido pelo WhatsApp (nada é guardado nem enviado sozinho), rodapé.
- **Visualização local.** `npm run ver`: compila a prévia e serve em 127.0.0.1 e no IPv4 privado da rede
  de casa, sem chave, recusando clientes fora da rede privada. Substitui o modo `--celular` (0008).
- **Hospedagem.** Netlify não será usado; a saída é estática, com caminhos relativos, pronta para o
  GitHub Pages (sem publicação até autorização).
