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
npm run midia -- gerar                                   # gera os WebP em midia/gerado/ (versionados: o Pages compila com eles)
npm run ver                                              # compila e abre: computador e celular de casa
```

Ver o site (PowerShell), um comando só, sem chave (decisão 0010):

```powershell
npm.cmd run ver
#   Computador:  http://localhost:4173/
#   Celular:     http://<IPv4 da rede de casa>:4173/   (mostrado no terminal; mesmo Wi-Fi)
```

Escuta só em 127.0.0.1 e no IPv4 privado da rede de casa, nunca em 0.0.0.0, e recusa clientes fora da rede privada. Nada fica exposto à internet.

Os originais ficam **fora do repositório**, em `../referencias/` (veja `midia/origens.json`). O registro completo de mídia (`midia/acervo.local.csv`, com créditos, autorizações e observações) também fica fora; sem ele, a compilação funciona e trata toda mídia como pendente (decisão 0009).

## Comandos

| Comando | O que faz |
|---|---|
| `npm run previa` | compila `saida/previa/`: só conteúdo aprovado e mídia autorizada; o resto é omitido |
| `npm run rascunho` | compila `saida/rascunho/`: inclui pendências (sem marca na tela), `noindex`. **Só uso local.** |
| `npm run publicacao` | compila `saida/publicacao/`; **falha** se houver qualquer pendência ou falta de revisão humana. O GitHub Pages roda isto a cada push na `main` ([publicação](docs/PUBLICACAO.md)) |
| `npm run ver` | compila a prévia e serve em `localhost:4173` e no IPv4 da rede de casa (celular) |
| `npm run servir` | serve `saida/previa` sem recompilar (`--modo rascunho` para o rascunho; `--so-computador` para só 127.0.0.1) |
| `npm run compartilhar` | refaz a prévia de compartilhamento (1200×630) e os ícones em `src/estaticos/` |
| `npm run verificar` | verificação estática da prévia (links, CSP, metadados, licenças, conteúdo vazado) |
| `npm test` | testes unitários e de integração (`node:test`) |
| `npm run test:midia` | testes do script de imagens (Python `unittest`) |
| `npm run test:e2e` | testes de interface e axe-core (Playwright + Chrome do sistema) |
| `npm run midia -- <comando>` | `conferir`, `gerar [--ids a,b]`, `creditos`, `manifesto`, `inspecionar ARQ`, `importar-mapa`, `adicionar` |
| `npm run capturas` | capturas de tela da prévia e do rascunho em `saida/capturas/` |
| `npm run estudos` | capturas de todas as seções (1440 e 390 px) em `saida/capturas/estudos/` |

## Organização

```
conteudo/        fonte única de verdade dos textos e dados (JSON com status por item)
midia/           manifesto.csv (id, arquivo, SHA-256), derivados.json (receitas), origens.json; acervo.local.csv fora do Git
  gerado/        WebP gerados + gerado.json (versionados desde a liberação das fotos, decisão 0011)
src/
  pagina.mjs     moldura da página (head, cabeçalho, main, rodapé, CSP, JSON-LD)
  secoes/        uma função por seção, com HTML escapado por construção
  css/           camadas: reset, tokens, base, layout, componentes, utilitarios
  js/            módulos do navegador (player, galeria, contato)
  marca/         logotipos SVG (só no computador, fora do Git até a aprovação visual)
  fontes/        WOFF2 + OFL.txt de cada família
  estaticos/     textura de granulação (SVG procedural)
scripts/         construir, verificar, servir, capturas, midia (+ midia/preparar.py)
tests/           unidade/ (node:test) e e2e/ (Playwright + axe-core)
docs/            arquitetura, conteúdo, mídia, testes, publicação, decisões
saida/           compilações (ignorada pelo Git)
```

Documentação detalhada: [docs/ARQUITETURA.md](docs/ARQUITETURA.md), [docs/CONTEUDO.md](docs/CONTEUDO.md), [docs/MIDIA.md](docs/MIDIA.md), [docs/TESTES.md](docs/TESTES.md), [docs/PUBLICACAO.md](docs/PUBLICACAO.md), [docs/decisoes/](docs/decisoes/).
