# Preparação de mídia

Script: `scripts/midia/preparar.py` (Python + Pillow 13.0.0 em `.venv`), chamado por `npm run midia -- <comando>`.

## Garantias
- **Originais intocados e fora do Git.** As pastas vêm de `midia/origens.json` (caminhos relativos), e cada original é conferido pelo SHA-256 registrado em `acervo.csv` antes do uso.
- **CSV real suportado:** BOM UTF-8, cabeçalho, delimitador `;` (ou `,`/tab, detectado), campos entre aspas. O `acervo.local.csv` é gravado no mesmo dialeto. `importar-mapa` lê o `mapa-das-fotos.csv` do protótipo **sem importar a coluna de observações**, que contém notas privadas.
- **Formato pelo conteúdo:** `terens-seu-bento-2026.jpg` é, na verdade, um WebP. Isso é detectado e registrado em `gerado.json`.
- **Cor:** o perfil ICC de origem é convertido para sRGB (intenção colorimétrica relativa) e depois descartado. Sem ajustes de cor, filtros ou edição generativa.
- **Sem metadados:** a imagem é reconstruída a partir dos pixels. EXIF, GPS, XMP, IPTC, ICC e comentários não sobrevivem (há teste e verificação por arquivo).
- **Reproduzível:** mesmos originais e mesmo Pillow/libwebp produzem os mesmos bytes. `gerado.json` registra hashes e versões, sem data e hora.
- **Sem ampliar:** larguras acima do original são reduzidas ao tamanho real.

## Comandos
| Comando | Uso |
|---|---|
| `conferir` | confere existência e SHA-256 dos originais em uso |
| `gerar [--ids a,b]` | gera os derivados de `derivados.json` em `midia/gerado/` (originais com status `fora` são pulados) |
| `creditos` | regenera `midia/CREDITOS.local.md` (fora do Git) a partir do acervo local |
| `manifesto` | regenera `midia/manifesto.csv` (versionado): só id, tipo, arquivo, pasta e SHA-256 do que o site usa |
| `inspecionar ARQ` | mostra formato real, EXIF, XMP e ICC de um arquivo |
| `adicionar --id … --arquivo … --pasta-origem … --tipo … --grupo …` | registra um novo original (calcula o SHA-256) |
| `importar-mapa --mapa CSV --pasta-origem CHAVE` | importa o mapa do protótipo |

Sobrescrever uma pasta: `npm run midia -- --origem midia-original=D:/fotos gerar`, ou a variável `TERENS_ORIGEM_MIDIA_ORIGINAL`.

## Por que `midia/gerado/` não vai para o Git
Nenhuma foto tem crédito nem autorização registrados. Versionar os derivados num repositório que pode se tornar público equivaleria a publicá-los. Quando houver autorização, a decisão de versionar ou gerar na publicação deve ser registrada em `docs/decisoes/`.

## Fontes
`src/fontes/archivo/` contém os WOFF2 e o `OFL.txt` oficial. A tabela `name` dos arquivos confirma Archivo 2.001 (Omnibus-Type) com licença OFL. A Bebas Neue (OFL, versão 2.000 nos arquivos do v1) **não** é distribuída: não é usada na base, e o logotipo não depende de fonte. O verificador recusa uma pasta de fonte sem arquivo de licença.
