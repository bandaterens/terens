// Ponto de entrada. Cada módulo só age se a sua seção existir na página
// (seções sem conteúdo aprovado não são geradas).
import { iniciarMenu } from './menu.mjs';
import { iniciarPlayer } from './player.mjs';
import { iniciarGaleria } from './galeria.mjs';
import { iniciarCarrossel } from './carrossel.mjs';
import { iniciarRevelar } from './revelar.mjs';
import { iniciarPedido } from './contato.mjs';

iniciarMenu(document.querySelector('[data-cabecalho]'));
iniciarPlayer(document.querySelector('[data-player]'));
iniciarGaleria(document.querySelector('[data-galeria]'));
iniciarCarrossel(document.querySelector('[data-carrossel]'));
iniciarRevelar();
iniciarPedido(document.querySelector('[data-pedido]'));
