# Restrições de publicação

**Nada foi publicado. Não há repositório remoto, organização, domínio nem hospedagem.**

Antes de qualquer publicação, todas estas condições precisam estar cumpridas:
1. `npm run publicacao` conclui sem bloqueios (revisão humana registrada em todos os `conteudo/*.json`, nenhum item `pendente`, toda mídia usada com crédito e autorização).
2. `node scripts/verificar.mjs --modo publicacao` sem erros.
3. `npm test`, `npm run test:midia` e `npm run test:e2e` passando, mais as verificações manuais de [TESTES.md](TESTES.md).
4. Logotipo aprovado visualmente pela banda (os SVGs atuais são uma vetorização aproximada, não o arquivo original da marca).
5. Endereço definido (`site.endereco`): a organização `bandaterens` e o repositório ainda não existem. Os termos de uso comercial da hospedagem precisam ser validados.
6. Autorização explícita para criar remoto, fazer commit, push e deploy.

O que **nunca** entra no repositório: originais, ZIPs, inventário e relatórios internos, comentários de terceiros, valores comerciais, `.venv`, `node_modules`, `saida/` e derivados de fotos não autorizadas (ver `.gitignore`).
