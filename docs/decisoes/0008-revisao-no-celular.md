# 0008 · Revisão no celular pela rede de casa (opcional)

**Situação:** substituída pela decisão 0010 (10/12/2026): um comando só, sem chave.

**Contexto.** O servidor de revisão escuta só em 127.0.0.1 (T03 §8), e o celular não alcança esse endereço.

**Decisão.** `node scripts/servir.mjs --modo rascunho --celular` abre um modo explícito e temporário:
escuta só no endereço privado da rede local (nunca em 0.0.0.0), recusa clientes fora da rede privada,
exige uma chave aleatória por execução (depois, cookie HttpOnly/SameSite=Strict) e desliga sozinho em
30 minutos. Sem `--celular`, nada muda.

**Riscos e limites.** Quem estiver na mesma rede e tiver o endereço com a chave vê o rascunho (fotos
pendentes inclusive) enquanto o servidor estiver ligado. Por isso: só em rede de casa, nunca em Wi-Fi
público, e não repassar o endereço. Na primeira vez, o Windows pode perguntar se o Node.js pode usar a
rede: permitir só em **redes privadas**. A alternativa sem rede é o modo celular do Chrome no computador
(F12, depois Ctrl+Shift+M).
