# 0012 · Estrada de Shows: cartografia da trajetória

**Situação:** implementada, homologada por Wallancy Raniery e publicada em 10/12/2026; corrigida no mesmo
dia (AfroBraz, ver abaixo).

**Contexto.** A seção "Por onde já passamos" deixa o zigue-zague e passa a ser um mapa desenhado à mão,
guiado pela posição real das cidades. O percurso aprovado por Wallancy Raniery tem cinco cidades e 21
registros: Brazópolis (12, começando obrigatoriamente pelo Sideral), Santa Rita do Sapucaí (1), Itajubá (3),
São Bento do Sapucaí (3), Paraisópolis (1) e o retorno a Brazópolis com o AfroBraz, a última parada.
O Tarta ficou fora (nome oficial não confirmado). Em São Bento, o terceiro evento é o Revelando São Bento
(corrigido em 14/12/2026, ver abaixo).

**Decisões.**
- Três partes separadas: os dados (`conteudo/lugares.json`: `cidades`, `lista` em ordem de percurso com a
  cidade de cada lugar, `retorno`); o agrupamento (`etapasDoPercurso`: lugares seguidos da mesma cidade
  formam uma etapa; voltar a uma cidade já visitada é um retorno); e a composição
  (`src/secoes/cartografia.mjs`).
- Os nomes seguem a grafia do percurso aprovado. Sete mudaram em relação à lista anterior (cada item
  guarda a grafia antiga em `nota`): Sideral Café → Sideral; Bar do Dito Cavichi → Bar do Dito Kavick;
  Brother’s Adega → Brothers Adega; Food Fest de Brazópolis → Food Fest;
  Praça da Matriz → Praça Matriz; Lar da Criança Monsenhor Noronha → Lar da Criança; Bloco da Barra →
  Bloco na Barra. Novos: VIZZ Festival, Loja do Alemão. O antigo "Afro Braz" passou a ser AfroBraz, a última parada.
- **Computador (a partir de 960 px):** um mapa em SVG, mais largo que o texto (até 70rem). As cidades estão
  nas posições reais, com o leste–oeste levemente esticado para acomodar os nomes. O teste de direções
  confere que, entre quaisquer duas cidades, o rumo desenhado fica a até 35° do real. Brazópolis é um laço
  em volta do nome da cidade: começa no Sideral, dá a volta e sai para o norte; a estrada vai a Santa
  Rita, desce a leste até Itajubá, corta para sudoeste até São Bento, sobe a noroeste até Paraisópolis e
  volta a Brazópolis. O AfroBraz fica ao lado do Sideral, fechando o laço.
- **Celular (até 959 px):** não é o mapa do computador reduzido. Em cima, um mapa pequeno da região em
  proporção real (só as cidades e o caminho). Embaixo, a estrada em faixa, como os mapas de estrada
  antigos: de cima para baixo, na ordem do percurso. A coluna de cada cidade fica na sua longitude, e
  entre uma cidade e outra a estrada se desloca para o lado em que a próxima está.
- Só linhas, curvas, pontos e tipografia (Bebas Neue nas cidades, Archivo nas paradas). Nenhuma imagem
  de fundo, nenhum mapa externo. A única indicação extra é a seta do norte.
- Os nomes ficam dentro do SVG e escalam junto com a estrada, então nunca se sobrepõem. Os tamanhos são
  medidas do desenho (atributo `font-size`, em unidades do viewBox), e não os tokens de tamanho da página.
  O menor nome fica com 13 px no celular de 320 px.
- Acessibilidade: os desenhos são decoração (`aria-hidden`). O percurso de verdade é uma lista ordenada por
  cidade (com o título "Retorno a Brazópolis, MG"), lida pelos leitores de tela.
- A luz percorre a estrada conforme a página desce e acende cada parada quando chega nela. No celular, a
  luz acompanha a linha de leitura; o mapa pequeno acende cidade por cidade. Com movimento reduzido ou sem
  JS, tudo fica aceso e parado.
- O pedido de show continua igual, depois da jornada, e não é mais uma parada.

**Testes.** `tests/unidade/estrada.test.mjs` cobre os dados, o agrupamento, a composição e as direções.
`tests/e2e/estrada.spec.mjs` cobre o percurso, a luz, o movimento reduzido e, de 320 a 1440 px, que não há
sobreposição entre nomes, nem entre nomes e estrada, que nada sai do desenho e que não há rolagem lateral.

**Correção (10/12/2026).** Wallancy Raniery corrigiu o nome do evento que encerra a jornada: é **AfroBraz**,
e não Frobraz. O AfroBraz é um único evento, então a ocorrência duplicada ("Afrobraz") no primeiro
agrupamento de Brazópolis saiu, e ele ficou só como a última parada, no retorno a Brazópolis. O percurso
passou a ter 21 registros. A cartografia, as animações e a identidade visual não mudaram; o ponto que a
duplicata ocupava no laço de Brazópolis apenas deixou de existir.

**Correção (14/12/2026).** Wallancy Raniery corrigiu uma informação histórica: em São Bento do Sapucaí, o
evento é o **Revelando São Bento**, e não "Réveillon de São Bento". O nome e o identificador mudaram
(`reveillon-sao-bento` → `revelando-sao-bento`, também nas chaves da composição). A posição no mapa, a
sequência do percurso, as conexões e a identidade visual não mudaram.
