# Publicação

**Endereço:** https://bandaterens.github.io/terens/ (GitHub Pages, repositório `bandaterens/terens`).
Decisão [0011](decisoes/0011-publicacao-github-pages.md).

Cada push na `main` roda `.github/workflows/pages.yml`: compila o site final
(`node scripts/construir.mjs --modo publicacao`), verifica (`node scripts/verificar.mjs --modo publicacao`)
e publica `saida/publicacao/`. Se houver qualquer pendência ou falta de revisão humana, a compilação
falha e nada é publicado.

Antes de cada push:
1. `npm run midia -- manifesto` depois de qualquer mudança no acervo (atualiza `manifesto.csv` e `liberacoes.csv`).
2. `npm run publicacao` e `node scripts/verificar.mjs --modo publicacao` sem erros.
3. `npm test`, `npm run test:midia` e `npm run test:e2e` passando.

Uma vez, no GitHub: repositório público e Settings → Pages → Source: **GitHub Actions**.

O que **nunca** entra no repositório: originais (nem em `midia/`), ZIPs, `referencias/`, relatórios,
o acervo completo (`*.local.*`), histórico interno, valores comerciais, `.venv`, `node_modules`,
`saida/` e segredos (ver `.gitignore`). Os derivados WebP de fotos liberadas entram (`midia/gerado/`).
