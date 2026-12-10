# 0005: Playwright com o navegador do sistema

- Situação: aceita (T02).
- Decisão: `channel: 'chrome'` (ou `TERENS_NAVEGADOR=msedge`), sem `npx playwright install`.
- Motivo: não baixar navegadores para a pasta global do usuário (`%LOCALAPPDATA%\ms-playwright`) nem alterar configurações da máquina.
- Consequência: os resultados dependem da versão do Chrome instalada (registrada nos relatórios). WebKit/Safari não é coberto. Exige teste manual em iPhone.
