// Ponto de entrada. Cada módulo só age se a sua parte existir na página.
import { iniciarLuz } from './luz.mjs';
import { iniciarMarca } from './marca.mjs';
import { iniciarPlayer } from './player.mjs';
import { iniciarFachada } from './fachada.mjs';
import { iniciarGaleria } from './galeria.mjs';
import { iniciarPedido } from './contato.mjs';
import { iniciarJornada } from './jornada.mjs';

document.documentElement.classList.add('js');
iniciarLuz();
iniciarMarca(document.querySelector('[data-cabecalho]'), document.querySelector('.abertura__titulo'));
iniciarPlayer(document.querySelector('[data-player]'));
iniciarFachada(document.querySelector('#fotos'));
iniciarGaleria(document.querySelector('#fotos'));
iniciarPedido(document.querySelector('[data-pedido]'));
iniciarJornada(document.querySelector('#shows'));
