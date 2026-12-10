# 0003: Originais e derivados não autorizados fora do Git

- Situação: aceita (T02), reavaliar quando houver autorizações.
- Decisão: originais ficam em `../referencias`, conferidos por SHA-256. Derivados ficam em `midia/gerado/` (ignorado). O `acervo.csv` registra origem, crédito e autorização.
- Consequência: um clone novo precisa dos originais para compilar com imagens. A prévia sem imagens continua compilável.
