# 0007 · Site sem cardápio comercial (ajuste T04)

**Situação:** decidida pelo Wallancy (10/12/2026).

**Decisão.** A interface pública apresenta a banda e leva ao contato direto. Não mostra formatos de show
como pacotes, duração, quantidade de horas, valores nem opções comerciais. A negociação acontece no
WhatsApp (ou, no futuro, com assessoria/agenciamento).

**Como está implementado.**
- `conteudo/formatos.json` foi retirado (T04 final). A seção Shows é só a relação de lugares onde a banda já tocou (`conteudo/lugares.json`).
- Os formatos e durações antigos estão em `conteudo/comercial.local.json`: arquivo interno, ignorado pelo Git
  (`*.local.json`), nunca lido pelo gerador.
- O verificador recusa, em qualquer modo, texto com "cerca de N", "N h", "N horas", "pacote", "preço" ou "valor".
- O Kikuchi é identificado somente como "baixista" (integrantes e contato).
