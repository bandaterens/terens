# 0009 · Acervo de mídia fora do Git, manifesto mínimo dentro (T04 final)

**Situação:** decidida (preparação para o primeiro commit; repositório futuro privado).

**Decisão.**
- `midia/acervo.local.csv` (ignorado): registro completo, com fotógrafo, crédito, autorização, status e observações internas.
- `midia/manifesto.csv` (versionado): só `id;tipo;arquivo_original;pasta_origem;sha256` das mídias usadas por
  `derivados.json` e dos logotipos. Regenerado por `npm run midia -- manifesto` (e automaticamente em `importar-mapa`/`adicionar`).
- `midia/CREDITOS.local.md` (ignorado): lista de créditos gerada do acervo local.
- Sem o acervo local (clone novo), o gerador e o script de mídia usam o manifesto e tratam toda mídia como
  pendente: a prévia omite as fotos e a publicação é recusada. Compilação e testes continuam funcionando.
- A validação acusa manifesto divergente do acervo local (SHA ou arquivo) e derivados com origem fora do manifesto.
