// HTML seguro por construção: toda interpolação em html`...` é escapada,
// exceto valores que já são HtmlSeguro (gerados por html`` ou por bruto()).
// bruto() só deve receber texto produzido pelo próprio gerador, nunca conteúdo.

export class HtmlSeguro {
  constructor(texto) { this.texto = texto; }
  toString() { return this.texto; }
}

const MAPA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapar = (v) => String(v).replace(/[&<>"']/g, (c) => MAPA[c]);

function converter(v) {
  if (v === null || v === undefined || v === false) return '';
  if (v instanceof HtmlSeguro) return v.texto;
  if (Array.isArray(v)) return v.map(converter).join('');
  return escapar(v);
}

export function html(partes, ...valores) {
  let saida = partes[0];
  for (let i = 0; i < valores.length; i++) saida += converter(valores[i]) + partes[i + 1];
  return new HtmlSeguro(saida);
}

export const bruto = (texto) => new HtmlSeguro(String(texto));

// JSON dentro de <script type="application/ld+json">: impede o fechamento da tag.
export const jsonEmScript = (obj) =>
  bruto(JSON.stringify(obj).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026'));

// Só aceita URLs http(s) absolutas ou caminhos relativos simples. Bloqueia javascript:, data: etc.
export function urlSegura(url) {
  const s = String(url);
  if (/^https:\/\/[^\s"'<>]+$/.test(s)) return s;
  if (/^(?:\.\/)?[a-z0-9][a-z0-9/_.-]*(?:\?[a-z0-9=&._-]*)?(?:#[a-z0-9_-]+)?$/i.test(s) && !s.includes('..')) return s;
  if (/^#[a-z0-9_-]+$/i.test(s)) return s;
  throw new Error(`URL não permitida: ${s}`);
}
