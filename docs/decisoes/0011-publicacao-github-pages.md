# 0011 · Publicação no GitHub Pages

**Situação:** preparada em 10/12/2026 (sem commit nem push até autorização).

**Contexto.** Wallancy Raniery pediu a publicação em https://bandaterens.github.io/terens/, com o
repositório `bandaterens/terens` público e publicação automática a cada push na `main`.

**Auditoria antes de abrir o repositório.** O histórico (1 commit) não contém fotos originais,
`referencias/`, `relatorios/`, `.env`, chaves, tokens nem e-mail pessoal (autor e committer usam o
endereço `noreply` do GitHub). Contém o número do WhatsApp de contato (`conteudo/site.json` e testes),
que é o mesmo do botão público do site, os SVGs do logotipo ainda sem aprovação visual (`src/marca/`)
e os nomes dos arquivos originais com SHA-256 (`midia/manifesto.csv`), sem as fotos.

**Decisões.**
- **Compilação no GitHub sem originais.** Os derivados WebP de `midia/gerado/` (fotos liberadas em
  10/12/2026, decisão 0010) passam a ser versionados. `midia/liberacoes.csv` (versionado, gerado por
  `npm run midia -- manifesto`) diz o que pode ser publicado: id, status, autorização e crédito público,
  sem observações nem fotógrafo. O acervo completo continua só no computador; quando ele existe, a
  compilação confere que as liberações batem com ele. Originais continuam fora (`/midia/*.jpg`).
- **Revisão humana registrada** em todos os `conteudo/*.json` (Wallancy Raniery, 10/12/2026, pedido de
  publicação com o conteúdo da prévia revisada). As 5 casas de show que faltavam e o complemento da
  origem do nome foram revisados e aprovados por Wallancy Raniery no mesmo dia. O logotipo vetorizado
  fica `fora` (o site não o usa) e o site mostra o nome TERÉNS composto em Bebas Neue. A publicação
  continua recusando qualquer pendência. O site publicado é igual à visualização local: mesmo corpo da
  página e mesmos arquivos; só a visualização local tem `noindex`.
- **Endereço e prévia de compartilhamento.** `site.endereco` = https://bandaterens.github.io/terens/.
  Título "Banda Teréns", descrição "Contrate nosso show.", Open Graph e `twitter:card`
  (`summary_large_image`) com endereço completo e `src/estaticos/compartilhar.jpg` (1200×630, TERÉNS em
  amarelo sobre grafite com a luz amarela); ícones `icone-32.png` e `icone-180.png`. Tudo refeito por
  `npm run compartilhar`.
- **Subcaminho /terens/.** Todos os caminhos são relativos. O teste `tests/e2e/publicacao.spec.mjs`
  serve a publicação em `/terens/` (`servir.mjs --base /terens/`) e confere fotos, fontes, ícones,
  prévia e vídeo.
- **Workflow** `.github/workflows/pages.yml`: em push na `main` (ou manual), compila em modo
  `publicacao`, verifica e publica `saida/publicacao` com as actions oficiais do Pages fixadas por commit.

**Antes da publicação definitiva (pedido de 10/12/2026).**
- Os SVGs do logotipo sem aprovação visual saíram dos arquivos rastreados (`git rm --cached`); as cópias
  locais continuam em `src/marca/`, protegidas por `/src/marca/*.svg` no `.gitignore`. Continuam no
  commit inicial já enviado: o histórico não foi reescrito.
- As anotações internas de processo foram retiradas de `conteudo/*.json` (referências a etapas de trabalho,
  inventário, protótipo e pendências) e o campo `contato.responsavel`, que não era usado, também. Ficaram
  os registros de origem (`[IG]`, `[FB]`, `[YT]`, `[Wallancy]`), de autorização e de revisão.
- O workflow perdeu o passo `configure-pages`, que exigiria permissão a mais sem ser necessário.

**Falta fazer no GitHub (pela pessoa dona do repositório).** Tornar o repositório público e, em
Settings → Pages, escolher "GitHub Actions" como origem.
