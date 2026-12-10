# Banda Teréns: site

Site estático de uma página para a Banda Teréns (Brazópolis, MG). HTML semântico, CSS em camadas e JavaScript em módulos ES, gerados por um compilador em Node.js **sem dependências de produção**.

> Estado: **identidade visual A+C consolidada (T04)**. **Nada está aprovado para publicação**: a compilação de publicação é recusada de propósito até que conteúdo, fotos e logotipo tenham aprovação registrada.

> **PowerShell no Windows:** use `npm.cmd` em vez de `npm` (a política de execução do Windows costuma bloquear o `npm.ps1`). Exemplo: `npm.cmd run rascunho`. No Git Bash, `npm` funciona.

## Requisitos

| Ferramenta | Versão usada | Para quê |
|---|---|---|
| Node.js | ≥ 24 (testado em 24.18) | gerador, servidor local, testes |
| Python | 3.14 (testado em 3.14.6) | preparação de imagens |
| Google Chrome ou Microsoft Edge | instalado no sistema | testes de interface (Playwright usa o navegador do sistema; nada é baixado) |

## Primeira execução (Windows, PowerShell ou Git Bash)

```bash
npm ci                                                   # Playwright e axe-core (só desenvolvimento)
python -m venv .venv                                     # ambiente local, não altera o Python do sistema
.venv/Scripts/python -m pip install -r scripts/midia/requirements.txt   # Linux/macOS: .venv/bin/python
npm run midia -- conferir                                # confere os originais pelo SHA-256
npm run midia -- gerar                                   # gera os WebP em midia/gerado/ (fora do Git)
npm run previa && npm run servir                         # http://127.0.0.1:4173/
```

Revisão do rascunho (PowerShell):

```powershell
npm.cmd run rascunho
node scripts/servir.mjs --modo rascunho              # computador: http://127.0.0.1:4173/
node scripts/servir.mjs --modo rascunho --celular    # celular no mesmo Wi-Fi: endereço com chave, 30 min
```

Os originais ficam **fora do repositório**, em `../referencias/` (veja `midia/origens.json`). O registro completo de mídia (`midia/acervo.local.csv`, com créditos, autorizações e observações) também fica fora; sem ele, a compilação funciona e trata toda mídia como pendente (decisão 0009).

## Comandos

| Comando | O que faz |
|---|---|
| `npm run previa` | compila `saida/previa/`: só conteúdo aprovado e mídia autorizada; o resto é omitido |
| `npm run rascunho` | compila `saida/rascunho/`: inclui pendências marcadas, faixa de aviso, `noindex`. **Só uso local.** |
| `npm run publicacao` | compila `saida/publicacao/`; **falha** se houver qualquer pendência ou falta de revisão humana |
| `npm run servir` | serve `saida/previa` em `127.0.0.1:4173` (`node scripts/servir.mjs --modo rascunho --porta 4174` para o rascunho) |
| `npm run verificar` | verificação estática da prévia (links, CSP, metadados, licenças, conteúdo vazado) |
| `npm test` | testes unitários e de integração (`node:test`) |
| `npm run test:midia` | testes do script de imagens (Python `unittest`) |
| `npm run test:e2e` | testes de interface e axe-core (Playwright + Chrome do sistema) |
| `npm run midia -- <comando>` | `conferir`, `gerar [--ids a,b]`, `creditos`, `manifesto`, `inspecionar ARQ`, `importar-mapa`, `adicionar` |
| `npm run capturas` | capturas de tela da prévia e do rascunho em `saida/capturas/` |
| `npm run estudos` | capturas de todas as seções (1440 e 390 px) em `saida/capturas/estudos/` |
| `node scripts/servir.mjs --modo rascunho --celular` | revisão no celular pela rede de casa, com chave, por 30 min (decisão 0008) |

## Organização

```
conteudo/        fonte única de verdade dos textos e dados (JSON com status por item)
midia/           manifesto.csv (id, arquivo, SHA-256), derivados.json (receitas), origens.json; acervo.local.csv fora do Git
  gerado/        WebP gerados + gerado.json (ignorado pelo Git até haver autorização)
src/
  pagina.mjs     moldura da página (head, cabeçalho, main, rodapé, CSP, JSON-LD)
  secoes/        uma função por seção, com HTML escapado por construção
  css/           camadas: reset, tokens, base, layout, componentes, utilitarios
  js/            módulos do navegador (player, galeria, contato)
  marca/         logotipos SVG (candidatos, aguardando aprovação visual)
  fontes/        WOFF2 + OFL.txt de cada família
  estaticos/     textura de granulação (SVG procedural)
scripts/         construir, verificar, servir, capturas, midia (+ midia/preparar.py)
tests/           unidade/ (node:test) e e2e/ (Playwright + axe-core)
docs/            arquitetura, conteúdo, mídia, testes, publicação, decisões
saida/           compilações (ignorada pelo Git)
```

Documentação detalhada: [docs/ARQUITETURA.md](docs/ARQUITETURA.md), [docs/CONTEUDO.md](docs/CONTEUDO.md), [docs/MIDIA.md](docs/MIDIA.md), [docs/TESTES.md](docs/TESTES.md), [docs/PUBLICACAO.md](docs/PUBLICACAO.md), [docs/decisoes/](docs/decisoes/).
