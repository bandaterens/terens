# Estratégia de testes

| Camada | Comando | Ferramenta | Cobre |
|---|---|---|---|
| Unidade e integração | `npm test` | `node:test` (embutido) | CSV real, HTML escapado, URLs seguras, validação do conteúdo, portão de aprovação nos 3 modos, publicação simulada com tudo aprovado, telefone fora do JSON-LD, derivado desatualizado, verificador acusando injeções (meta de IA, preço, script inline, recurso ausente, host externo, conteúdo pendente, falta de main/skip link), metadados de imagem, contraste dos tokens, licenças de fontes, SVGs sem texto ou fonte, `.gitignore` |
| Mídia | `npm run test:midia` | Python `unittest` | dialeto CSV, importação sem observações privadas, remoção de EXIF/GPS/XMP/ICC/comentário, orientação EXIF, determinismo, original intacto, SHA-256 divergente, formato pelo conteúdo, recorte |
| Verificação estática | `npm run verificar` | `scripts/verificar.mjs` | mesma checagem aplicada a uma saída real |
| Interface | `npm run test:e2e` | Playwright 1.65.2 + Chrome do sistema | carregamento sem erros e sem terceiros, landmarks, skip link, foco visível em todos os elementos tabuláveis, sem rolagem horizontal e menu inteiro em 320, 390 e 1440 px, movimento reduzido, player, formulário (sem enviar), prévia sem pendências, rascunho com galeria e foto ampliada |
| Acessibilidade automática | (dentro do e2e) | axe-core 4.14.1 (WCAG 2.0/2.1/2.2 A e AA) | regras automáticas |

Todos os testes de interface **bloqueiam qualquer acesso externo** (YouTube, WhatsApp, redes). Nenhuma mensagem é enviada.

## O que os testes automáticos NÃO provam
Ausência de violações no axe-core não é aprovação de acessibilidade. Antes de publicar, ainda falta:
- navegação completa com **NVDA** (Windows) e **VoiceOver** (iPhone);
- zoom de 200% e 400% (reflow), modo de alto contraste do Windows;
- revisão humana de textos alternativos e da ordem de leitura;
- teste em **iPhone/Safari real** e Firefox;
- Lighthouse (desempenho) em rede móvel simulada.

## T04 final
- `tests/unidade/t04-final.test.mjs`: sem linha do tempo, filtros, legendas classificatórias, campo "Tipo de evento" e telefone visível; Sideral Café em primeiro; mensagem natural do WhatsApp; acervo, créditos, histórico e dados comerciais fora do Git, manifesto dentro.
- `tests/e2e/interacoes.spec.mjs`: o botão abre a conversa do WhatsApp numa aba nova com a mensagem certa; no teste, o pedido a `wa.me` é registrado e **abortado** (nada é enviado). Book: botões, teclado (setas), arraste com o mouse e foto ampliada inteira.
- `tests/e2e/estrutura.spec.mjs`: axe-core também no **rascunho completo** (com fotos e logo), em desktop e celular.
