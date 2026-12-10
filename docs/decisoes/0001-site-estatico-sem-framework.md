# 0001: Site estático, sem framework e sem dependência de produção

- Situação: aceita (T01, aprovada na T02).
- Contexto: site de uma página, de banda, mantido por poucas pessoas, hospedagem estática.
- Decisão: HTML gerado por Node.js puro, CSS em camadas, módulos ES nativos. Playwright e axe-core apenas como `devDependencies`, com versões exatas e lockfile.
- Consequências: nenhum bundler. O build roda com o Node instalado. A segurança (CSP estrita) é mais simples.
