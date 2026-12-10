# Arquitetura

## Princípios
1. **Estático, sem framework, sem dependência de produção.** O navegador recebe HTML, um CSS, módulos JS, fontes e imagens.
2. **Melhoria progressiva.** Todo o conteúdo sai pronto no HTML. Sem JS: os vídeos são links para o YouTube, as fotos são links para a versão grande e o WhatsApp é um link direto. O JS só acrescenta comportamento (player, filtros, foto ampliada, mensagem montada).
3. **Fonte única de verdade.** Textos e dados ficam só em `conteudo/*.json`. Origem, crédito e autorização das mídias ficam só em `midia/acervo.csv`. Receitas de imagem ficam só em `midia/derivados.json`. Dimensões e hashes dos arquivos gerados ficam só em `midia/gerado/gerado.json`, escrito pela máquina. Nada é repetido no HTML nem no JS.
4. **Publicação governada por dados** (ver [CONTEUDO.md](CONTEUDO.md)).

## Fluxo

```
referencias/ (originais, fora do Git)
      │  npm run midia -- gerar   (Python + Pillow, .venv)
      ▼
midia/gerado/*.webp + gerado.json        conteudo/*.json   midia/manifesto.csv (+ acervo.local.csv)
      └──────────────┬──────────────────────────┘
                     ▼
   scripts/construir.mjs --modo previa|rascunho|publicacao
     1. carrega e valida (lib/conteudo.mjs)
     2. portão de aprovação por modo (lib/aprovacao.mjs)
     3. renderiza seções (src/secoes) dentro da moldura (src/pagina.mjs) com html`` escapado
     4. empacota CSS (@import resolvido), copia JS, fontes, estáticos e só as mídias usadas
                     ▼
              saida/<modo>/   →   scripts/verificar.mjs (segunda barreira, independente)
```

## Segurança
- **HTML seguro por construção** (`scripts/lib/html.mjs`): toda interpolação é escapada, e URLs passam por `urlSegura` (bloqueia `javascript:`, `data:`, `http:` e `..`). O JSON-LD é serializado sem possibilidade de fechar a tag `<script>`.
- **CSP via `<meta>`** (o GitHub Pages não permite cabeçalhos próprios): `default-src 'self'`, sem `unsafe-inline`, e `frame-src` só para `youtube-nocookie.com`. Por isso não há `<style>`, `style=""`, `on*=` nem script inline. O verificador garante isso.
- **JS do navegador** sem `eval`, `Function`, `innerHTML` e `document.write`. Os elementos são criados com a API do DOM.
- **Terceiros só após ação do usuário:** nenhuma requisição externa no carregamento. O iframe do YouTube nasce no clique, e a capa é local (não há miniatura do `i.ytimg.com`).
- **Links externos** com `rel="noopener noreferrer"`, mais `<meta name="referrer" content="strict-origin-when-cross-origin">`.
- **Servidor local** só em `127.0.0.1`, com proteção contra travessia de diretório e `nosniff`.

## CSS
Camadas em `src/css/site.css`: `reset → tokens → base → layout → componentes → utilitarios`. Os tokens (`tokens.css`) guardam as paletas aprovadas (principal `#FDEC00`/`#353938` e alternativa `#FFEC4B`/`#363634`, ativada por `data-paleta="alternativa"` no `<html>`), além de luz âmbar, granulação e escala tipográfica fluida. A base é mobile-first. O menu quebra linha em vez de rolar escondido (corrige o corte do v1). `prefers-reduced-motion` e `prefers-contrast` são tratados.

## O que ainda não é definitivo
Direção artística (tipografia de display, composição, efeito "janelas", tratamento das fotos) fica para a T03. A base atual existe para validar a engenharia, a acessibilidade e o portão de aprovação.

## Direção visual (A+C aprovada no ajuste T04)

- `conteudo/site.json → direcao` decide qual estudo vale (decisão 0006). Hoje: `ac`, aprovada. O seletor só
  aparece no rascunho e só quando há mais de um estudo.
- Luz ambiente: `ctx.luz()` põe uma cópia pequena e desfocada da própria foto atrás dela (decorativa, `alt=""`).
  Só existe se a foto principal passou pelo portão.
- Sem cardápio comercial (decisão 0007) e revisão no celular opcional (decisão 0008).
- Estrutura comum (marcação, layout, carrossel, menu) em `src/secoes/`, `src/css/componentes/` e `src/js/`;
  o que muda por direção em `src/css/direcoes/<id>.css`.
- `src/js/revelar.mjs` marca `[data-revelar]` ao entrar na tela; só a direção A+C usa o efeito.
  Com movimento reduzido ou sem JS, nada fica escondido.
- Capturas dos estudos: `npm run estudos` (ou `node scripts/capturas-estudos.mjs --destino <pasta>`).

**Consolidar depois da escolha:** preencher `direcao.escolhida` e, com revisão humana, `status: "aprovado"`.
Opcionalmente, apagar o arquivo da direção descartada e retirá-lo de `estudos`; se o estudo vencedor for
definitivo, as regras dele podem migrar para os componentes, e o seletor deixa de aparecer sozinho
quando houver um só estudo.
