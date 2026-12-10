# Conteúdo e controle de aprovação

## Status de cada item
Todo objeto de `conteudo/*.json` que vai para a página tem:

| Campo | Valores | Significado |
|---|---|---|
| `status` | `aprovado` | pode aparecer (se a mídia dele também estiver liberada) |
| | `pendente` | aguarda decisão. Omitido na prévia e **bloqueia** a publicação |
| | `fora` | decidido que não entra. Nunca aparece, nem no rascunho |
| `fonte` | texto | de onde veio a informação (`[Wallancy]`, `[IG]`, `[FB]`, `[YT]`, `[Dedução]`…) |

Cada arquivo também tem um bloco `revisao` (`aprovado_por`, `em`). **A publicação exige esse bloco preenchido em todos os arquivos.** Ele registra a revisão humana. A classificação inicial feita na T02 não substitui essa revisão.

## Mídias (`midia/manifesto.csv` + `midia/acervo.local.csv`)
O manifesto (versionado) diz quais arquivos o site usa e o SHA-256 de cada um. O acervo local (fora do Git) guarda fotógrafo, crédito, autorização, status e observações. Uma mídia só é publicável com `status=aprovado`, `autorizacao=concedida` e `credito_publico` preenchido. O item de conteúdo pode estar aprovado e, mesmo assim, ficar fora porque a mídia não está liberada (é o caso atual da foto da banda e de todas as fotos).

## Modos de compilação
| Modo | Itens `aprovado` | Itens `pendente` | Mídia sem autorização | Uso |
|---|---|---|---|---|
| `previa` | entram | omitidos, sem substituto | omitida | revisão local segura |
| `rascunho` | entram | entram com selo **PENDENTE** | entra com selo | trabalho visual local. `noindex`, faixa de aviso. **Nunca publicar** |
| `publicacao` | entram | **compilação recusada** | **compilação recusada** | única saída publicável |

O resumo de cada compilação (itens omitidos e pendências) fica em `saida/relatorios/<modo>.json`.

## Regras fixas (T01/T02)
- Não publicar valores comerciais (o verificador recusa `R$ <número>` e "cachê").
- Não usar comentários de terceiros: `recados.json` está vazio. Os textos ficam só no inventário privado.
- Não publicar formações históricas deduzidas. Formatos, durações e valores de show não entram no site (decisão 0007); ficam só em `conteudo/comercial.local.json`, fora do Git.
- O telefone do contato **nunca** aparece na página, no rodapé, em metadados, Open Graph ou dados estruturados. Ele só existe no link do WhatsApp montado pelo formulário (o verificador recusa qualquer outra ocorrência).
- O histórico da banda (linha do tempo, primeiro show, notas afetivas) é material interno: `conteudo/interno/historico.json`, fora do site e do Git.
- Nenhuma meta interna de ferramenta de IA (o verificador recusa).

## Para aprovar algo
1. Confirme com a banda e mude `status` para `aprovado` (ou `fora`).
2. Para fotos: preencha `fotografo`, `credito_publico` e `autorizacao=concedida` no `midia/acervo.local.csv` e rode `npm run midia -- creditos` (gera `midia/CREDITOS.local.md`).
3. Quando um arquivo inteiro estiver revisado, preencha `revisao.aprovado_por` e `revisao.em`.
4. Rode `npm run publicacao && node scripts/verificar.mjs --modo publicacao`.
