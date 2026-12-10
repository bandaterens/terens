# 0006 · Direções visuais em estudo (T03)

**Situação:** decidida. A+C aprovada como base pelo Wallancy (ajuste T04, 10/12/2026); A descartada e removida (`src/css/direcoes/a.css`). O mecanismo continua disponível para estudos futuros.

**Contexto.** A T03 pede dois estudos (A · Palco cinematográfico; A+C · Palco e "Um milhão de janelas")
sobre o mesmo HTML, alternáveis no Chrome, sem que a publicação carregue o que não foi escolhido.

**Decisão.**
- A direção é um item de conteúdo: `conteudo/site.json → direcao` (`status`, `estudos`, `escolhida`).
  Passa pelo mesmo portão de aprovação dos textos e das fotos.
- O `<html>` recebe `data-direcao="<id>"`. A base fica em `src/css/` (camadas comuns); cada direção tem
  `src/css/direcoes/<id>.css`, com só o que muda, na camada `direcao`.
- **Rascunho:** todas as direções em `estudos`, mais o seletor (`src/rascunho/`), que também lê `?direcao=<id>`.
- **Prévia e publicação:** só a direção `escolhida`, e só se `status` for `aprovado`. Sem escolha aprovada,
  nenhuma direção é aplicada e a publicação é recusada. A pasta `src/rascunho/` nunca é copiada.
- O verificador independente recusa, fora do rascunho: seletor, pasta `rascunho/`, ou CSS de direção
  diferente da indicada no `<html>`.

**Como consolidar depois da escolha.** Ver `docs/ARQUITETURA.md`, seção "Direção visual".
