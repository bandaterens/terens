// Estrada de Shows: a cartografia da trajetória da Teréns pela região.
// Três partes separadas:
//   1. os dados (conteudo/lugares.json: cidades, lugares em ordem de percurso, cada um com a sua cidade);
//   2. o agrupamento (etapasDoPercurso: lugares seguidos da mesma cidade formam uma etapa; quando a
//      estrada volta a uma cidade já visitada, a etapa é um retorno);
//   3. a composição visual (este arquivo): onde cada cidade e cada parada ficam no desenho.
// O desenho segue a posição real das cinco cidades (GEO), com liberdade para acomodar os nomes:
// no computador, um mapa desenhado; no celular, um mapa pequeno da região e a estrada em faixa
// (como os mapas de estrada antigos), deslocando-se para leste ou oeste conforme a cidade.
// Só linhas, curvas, pontos e tipografia. Nenhum mapa externo, nenhuma imagem de fundo.
import { html } from '../../scripts/lib/html.mjs';

// 1) Referência geográfica: centro aproximado de cada cidade (graus). Orienta a composição; não aparece.
export const GEO = {
  brazopolis: { lat: -22.4744, lon: -45.6164 },
  'santa-rita': { lat: -22.2522, lon: -45.7036 },
  itajuba: { lat: -22.4256, lon: -45.4528 },
  'sao-bento': { lat: -22.6886, lon: -45.7308 },
  paraisopolis: { lat: -22.5539, lon: -45.7803 },
};

// 2) Agrupamento por cidade, na ordem do percurso.
export function etapasDoPercurso(lugares, cidades) {
  const porId = new Map(cidades.map((c) => [c.id, c]));
  const etapas = [];
  const visitadas = new Set();
  for (const l of lugares) {
    const cidade = porId.get(l.cidade);
    if (!cidade) continue;
    const ultima = etapas.at(-1);
    if (ultima?.cidade.id === cidade.id) { ultima.paradas.push(l); continue; }
    etapas.push({ cidade, retorno: visitadas.has(cidade.id), paradas: [l] });
    visitadas.add(cidade.id);
  }
  return etapas;
}

// 3a) Computador: mapa desenhado (unidades do viewBox; 1000 de largura).
// Cada parada: [x, y, lado do nome, quebra?]. Lado: e (esquerda), d (direita), c (acima), b (abaixo).
// Brazópolis é um laço em volta do nome da cidade: começa no Sideral, dá a volta e sai para o norte
// (Santa Rita); a estrada desce a leste (Itajubá), corta para sudoeste (São Bento), sobe a noroeste
// (Paraisópolis) e volta a Brazópolis, fechando o laço na Frobraz, ao lado do ponto de partida.
const LARGO = {
  largura: 1000, corpoCidade: 44, corpoUf: 12,
  altura: 940,
  fonte: 16, entrelinha: 19, folga: 14, raio: 6.5,
  paradas: {
    sideral: [405, 470, 'e'],
    'central-bar': [410, 558, 'e'],
    'seu-bento': [456, 656, 'e'],
    'dito-kavick': [540, 700, 'b', true],
    brothers: [632, 680, 'd'],
    colibri: [684, 600, 'd'],
    carnabraz: [692, 530, 'd'],
    afrobraz: [692, 450, 'd'],
    'romeu-julieta': [688, 372, 'd', true],
    'food-fest': [650, 300, 'd'],
    'musica-na-praca': [560, 258, 'c', true],
    'praca-matriz': [482, 252, 'c', true],
    'lar-crianca': [420, 305, 'e'],
    picoos: [300, 160, 'e'],
    'espaco-goma': [845, 330, 'd'],
    jybaa: [859, 405, 'd'],
    vizz: [845, 480, 'd'],
    'bar-do-tiao': [478, 850, 'b'],
    'bloco-na-barra': [365, 845, 'b', true],
    'reveillon-sao-bento': [250, 870, 'b', true],
    'loja-do-alemao': [150, 650, 'e'],
    frobraz: [390, 392, 'c'],
  },
  // Nome de cada cidade: [x, y da linha de base, alinhamento]. O retorno não repete o nome.
  cidades: {
    brazopolis: [552, 486, 'middle'],
    'santa-rita': [200, 100, 'start'],
    itajuba: [848, 288, 'start'],
    'sao-bento': [548, 905, 'start'],
    paraisopolis: [166, 614, 'start'],
  },
  // Pontos de passagem entre duas paradas (curvas da estrada fora das cidades).
  desvios: {
    'lar-crianca>picoos': [[398, 262], [340, 214]],
    'picoos>espaco-goma': [[380, 136], [610, 150], [790, 205], [828, 262]],
    'vizz>bar-do-tiao': [[860, 560], [855, 690], [790, 790], [600, 828]],
    'reveillon-sao-bento>loja-do-alemao': [[192, 822], [156, 730]],
    'loja-do-alemao>frobraz': [[150, 560], [215, 455], [300, 405]],
  },
  norte: [955, 70],
};

// 3b) Celular: a estrada em faixa, de cima para baixo, na ordem do percurso. A coluna de cada cidade
// fica na sua longitude real (oeste à esquerda, leste à direita): entre uma cidade e outra a estrada
// se desloca para o lado em que a próxima está. Os nomes ficam do lado com mais espaço.
const ESTREITO = { largura: 300, corpoCidade: 24, corpoUf: 10, fonte: 14, entrelinha: 17, folga: 13, raio: 5.5, cidade: 24, linhaCidade: 22 };
// Mapa pequeno da região (celular), em proporção real: as cinco cidades e o caminho entre elas.
const MINI = {
  largura: 300, x0: 98, x1: 228, y0: 46, raio: 5,
  // nome: [dx, dy, alinhamento] a partir do ponto da cidade
  nomes: { brazopolis: [-10, -4, 'end', false], 'santa-rita': [-11, -4, 'end', true], itajuba: [11, 5, 'start', false], 'sao-bento': [11, 11, 'start', false], paraisopolis: [-11, 5, 'end', false] },
};

const LON = Object.values(GEO).map((g) => g.lon);
const LAT = Object.values(GEO).map((g) => g.lat);
const LON_MIN = Math.min(...LON), LON_MAX = Math.max(...LON), LAT_MAX = Math.max(...LAT), LAT_MIN = Math.min(...LAT);
const KM_LAT = 111.0, KM_LON = 111.0 * Math.cos((22.47 * Math.PI) / 180);

// Quebra um nome em duas linhas equilibradas (no espaço que deixa as linhas mais parecidas).
export function quebrar(nome) {
  const p = nome.split(' ');
  if (p.length < 2) return [nome];
  let melhor = [nome], pior = Infinity;
  for (let i = 1; i < p.length; i++) {
    const a = p.slice(0, i).join(' '), b = p.slice(i).join(' ');
    const m = Math.max(a.length, b.length);
    if (m < pior) { pior = m; melhor = [a, b]; }
  }
  return melhor;
}

// Curva suave que passa por todos os pontos (Catmull-Rom convertida em Bézier cúbica).
function curva(pts, reto = false) {
  const seg = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    if (reto) { seg.push([p1, [p1[0] + (p2[0] - p1[0]) / 3, p1[1] + (p2[1] - p1[1]) / 3], [p1[0] + (2 * (p2[0] - p1[0])) / 3, p1[1] + (2 * (p2[1] - p1[1])) / 3], p2]); continue; }
    seg.push([p1, [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6], p2]);
  }
  const d = seg.length ? `M${f(pts[0][0])} ${f(pts[0][1])}${seg.map(([, a, b, c]) => `C${f(a[0])} ${f(a[1])} ${f(b[0])} ${f(b[1])} ${f(c[0])} ${f(c[1])}`).join('')}` : '';
  // Comprimento acumulado até o fim de cada trecho (amostrado), para acender cada parada na hora certa.
  const acum = [0];
  for (const [a, b, c, e] of seg) {
    let s = 0, ant = a;
    for (let k = 1; k <= 48; k++) {
      const t = k / 48, u = 1 - t;
      const q = [0, 1].map((j) => u * u * u * a[j] + 3 * u * u * t * b[j] + 3 * u * t * t * c[j] + t * t * t * e[j]);
      s += Math.hypot(q[0] - ant[0], q[1] - ant[1]); ant = q;
    }
    acum.push(acum.at(-1) + s);
  }
  return { d, acum, total: acum.at(-1) || 1 };
}
const f = (n) => (Math.round(n * 10) / 10).toString();
const fr = (n) => (Math.round(n * 10000) / 10000).toString();

// Um nome de parada como texto SVG, encostado no ponto pelo lado indicado.
function rotulo([x, y], lado, linhas, m) {
  const { folga, entrelinha: lh } = m;
  const altura = (linhas.length - 1) * lh;
  const ancora = { e: 'end', d: 'start', c: 'middle', b: 'middle' }[lado];
  const tx = lado === 'e' ? x - folga : lado === 'd' ? x + folga : x;
  // y da linha de base da primeira linha (o texto fica centrado verticalmente no ponto nos lados).
  const ty = lado === 'c' ? y - folga - altura - lh * 0.28
    : lado === 'b' ? y + folga + lh * 0.72
      : y - altura / 2 + lh * 0.36;
  return html`<text class="mapa__nome" x="${f(tx)}" y="${f(ty)}" font-size="${m.fonte}" text-anchor="${ancora}">${linhas.map((t, i) => html`<tspan x="${f(tx)}"${i ? html` dy="${lh}"` : ''}>${t}</tspan>`)}</text>`;
}

function nomeDaCidade(cidade, [x, y], ancora, m, linhas = [cidade.nome], lh = 0) {
  const y0 = y - (linhas.length - 1) * lh;
  return html`<text class="mapa__cidade" x="${f(x)}" y="${f(y0)}" font-size="${m.corpoCidade}" text-anchor="${ancora}">${linhas.map((t, i) => html`<tspan x="${f(x)}"${i ? html` dy="${lh}"` : ''}>${t}</tspan>`)}<tspan class="mapa__uf" dx="6" font-size="${m.corpoUf}">${cidade.uf}</tspan></text>`;
}

// Monta um desenho: a estrada (trilho pontilhado + luz que acende) passando por todos os pontos e,
// por cima, as paradas e os nomes. data-l: fração da estrada em que cada parada fica (0 a 1);
// data-t: a partir de que ponto do avanço da página ela acende (no mapa largo, o mesmo que data-l).
function desenho(tipo, { largura, altura }, pts, marcas, camadas, extra = '', reto = false) {
  const { d, acum, total } = curva(pts, reto);
  const l = (i) => fr(acum[i] / total);
  return html`<svg class="mapa mapa--${tipo}" data-mapa="${tipo}" viewBox="0 0 ${largura} ${f(altura)}" aria-hidden="true" focusable="false">
  ${extra}<path class="estrada__trilho" d="${d}"/>
  <path class="estrada__luz" d="${d}" pathLength="1"/>
  ${camadas(l, marcas)}
</svg>`;
}

function rosa([x, y]) {
  return html`<g class="mapa__norte"><path d="M${x} ${y + 26}V${y - 8}M${x - 5} ${y - 1}L${x} ${y - 10}L${x + 5} ${y - 1}"/><text x="${x}" y="${y - 16}" font-size="12" text-anchor="middle">N</text></g>`;
}

function comporLargo(etapas) {
  const m = LARGO;
  const pts = [], marcas = [];
  let anterior = null;
  for (const e of etapas) {
    for (const p of e.paradas) {
      const pos = m.paradas[p.id];
      if (!pos) throw new Error(`cartografia: falta a posição de "${p.id}" no mapa do computador`);
      for (const v of (anterior && m.desvios[`${anterior}>${p.id}`]) || []) pts.push(v);
      marcas.push({ p, e, i: pts.length, pos });
      pts.push([pos[0], pos[1]]);
      anterior = p.id;
    }
  }
  const camadas = (l) => html`${etapas.filter((e) => !e.retorno).map((e) => {
    const c = m.cidades[e.cidade.id];
    const primeira = marcas.find((k) => k.e === e);
    return c && html`<g class="mapa__marco" data-l="${l(primeira.i)}" data-t="${l(primeira.i)}">${nomeDaCidade(e.cidade, c, c[2], m)}</g>`;
  })}
  ${marcas.map((k, n) => html`<g class="mapa__parada${n === 0 ? ' mapa__parada--inicio' : ''}${n === marcas.length - 1 ? ' mapa__parada--fim' : ''}" data-l="${l(k.i)}" data-t="${l(k.i)}" data-id="${k.p.id}"><circle cx="${k.pos[0]}" cy="${k.pos[1]}" r="${m.raio}"/>${rotulo(k.pos, k.pos[2], k.pos[3] ? quebrar(k.p.nome) : [k.p.nome], m)}</g>`)}`;
  return desenho('largo', m, pts, marcas, camadas, rosa(m.norte));
}

// Celular: a faixa é calculada (não desenhada à mão): cada cidade na sua coluna de longitude.
function colunaDe(id) {
  const g = GEO[id];
  return 30 + ((g.lon - LON_MIN) / (LON_MAX - LON_MIN)) * (ESTREITO.largura - 54);
}
const LARGURA_LETRA = 0.56; // largura média de uma letra da Archivo, em fração do corpo (estimativa)

function comporEstreito(etapas, retorno) {
  const m = ESTREITO;
  const pts = [], marcas = [], cidades = [];
  let y = 46;
  etapas.forEach((e, n) => {
    const x = colunaDe(e.cidade.id);
    const lado = x <= m.largura / 2 ? 'd' : 'e';
    const espaco = (lado === 'd' ? m.largura - x : x) - m.folga - 10;
    const s = lado === 'd' ? 1 : -1;
    if (n > 0) {
      // Trecho entre cidades: sai reto da última parada, faz a curva para a coluna da próxima cidade.
      const [xa, ya] = pts.at(-1);
      // Curva em S, amostrada em pontos próximos (sem ganchos): x acompanha uma rampa suave.
      pts.push([xa, ya + 11]);
      for (let k = 0; k <= 8; k++) {
        const u = k / 8, sv = u * u * (3 - 2 * u);
        pts.push([xa + (x - xa) * sv, ya + 22 + u * 86]);
      }
      y = ya + 150 + (e.retorno && retorno ? 8 : 0);
    }
    const linhasCidade = (e.cidade.nome.length * 0.46 * m.cidade + 24 > espaco + 8) ? quebrar(e.cidade.nome) : [e.cidade.nome];
    y += (linhasCidade.length - 1) * m.linhaCidade;
    cidades.push({ e, x: x + s * m.folga, y, ancora: lado === 'd' ? 'start' : 'end', i: pts.length, linhas: linhasCidade });
    y += 34;
    e.paradas.forEach((p, k) => {
      const linhas = p.nome.length * m.fonte * LARGURA_LETRA > espaco - 8 * Math.abs(Math.sin(k * 1.7)) ? quebrar(p.nome) : [p.nome];
      const px = x + 8 * Math.sin(k * 1.7) * (e.paradas.length > 1 ? 1 : 0);
      y += (linhas.length - 1) * m.entrelinha / 2;
      // Até a primeira parada, a estrada desce em passos curtos (curva sem dobras).
      if (n > 0 && k === 0) for (let yy = pts.at(-1)[1] + 11; yy < y - 6; yy += 11) pts.push([px, yy]);
      marcas.push({ p, e, i: pts.length, pos: [px, y, lado], linhas });
      pts.push([px, y]);
      y += 38 + (linhas.length - 1) * m.entrelinha / 2;
    });
    y -= 38;
  });
  const altura = y + 40;
  const t = (k) => fr(k.pos[1] / altura);
  const camadas = (l) => html`${cidades.map((c) => {
    const primeira = marcas.find((k) => k.e === c.e);
    return html`<g class="mapa__marco" data-l="${l(primeira.i)}" data-t="${t(primeira)}">${c.e.retorno && retorno && html`<text class="mapa__retorno" x="${f(c.x)}" y="${f(c.y - 32)}" font-size="${m.corpoUf}" text-anchor="${c.ancora}">${retorno}</text>`}${nomeDaCidade(c.e.cidade, [c.x, c.y], c.ancora, m, c.linhas, m.linhaCidade)}</g>`;
  })}
  ${marcas.map((k, n) => html`<g class="mapa__parada${n === 0 ? ' mapa__parada--inicio' : ''}${n === marcas.length - 1 ? ' mapa__parada--fim' : ''}" data-l="${l(k.i)}" data-t="${t(k)}" data-id="${k.p.id}"><circle cx="${f(k.pos[0])}" cy="${f(k.pos[1])}" r="${m.raio}"/>${rotulo(k.pos, k.pos[2], k.linhas, m)}</g>`)}`;
  const { acum, total } = curva(pts);
  return { svg: desenho('estreito', { largura: m.largura, altura }, pts, marcas, camadas), marcas, l: (i) => acum[i] / total };
}

// Mapa pequeno da região (celular): proporção real entre as cidades, sem distorção.
function comporMini(etapas, faixa) {
  const m = MINI;
  const escala = (m.x1 - m.x0) / ((LON_MAX - LON_MIN) * KM_LON);
  const pos = (id) => {
    const g = GEO[id];
    return [m.x0 + (g.lon - LON_MIN) * KM_LON * escala, m.y0 + (LAT_MAX - g.lat) * KM_LAT * escala];
  };
  const altura = m.y0 + (LAT_MAX - LAT_MIN) * KM_LAT * escala + 30;
  const pts = etapas.map((e) => pos(e.cidade.id));
  const marcas = etapas.map((e, i) => ({ e, i }));
  const primeiraNaFaixa = (e) => faixa.marcas.find((k) => k.e === e);
  const camadas = (l) => html`${marcas.map((k) => {
    const [x, y] = pts[k.i];
    const [dx, dy, a, q] = m.nomes[k.e.cidade.id] ?? [11, 5, 'start', false];
    const ls = q ? quebrar(k.e.cidade.nome) : [k.e.cidade.nome];
    const tx = x + dx;
    const tf = primeiraNaFaixa(k.e).i; // o ponto da cidade acende junto com a primeira parada dela na faixa
    return html`<g class="mapa__parada mapa__parada--cidade${k.i === 0 ? ' mapa__parada--inicio' : ''}" data-l="${l(k.i)}" data-t="${fr(faixa.l(tf))}"><circle cx="${f(x)}" cy="${f(y)}" r="${m.raio}"/>${!k.e.retorno && html`<text class="mapa__nome-cidade" font-size="16" x="${f(tx)}" y="${f(y + dy - (ls.length - 1) * 16)}" text-anchor="${a}">${ls.map((t, i) => html`<tspan x="${f(tx)}"${i ? html` dy="16"` : ''}>${t}</tspan>`)}</text>`}</g>`;
  })}`;
  return desenho('mini', { largura: m.largura, altura }, pts, marcas, camadas, rosa([m.largura - 22, 34]), true);
}

// retorno: o rótulo aprovado para a volta a uma cidade ("Retorno a"), ou null.
export function cartografia(etapas, { retorno = null } = {}) {
  if (!etapas.length) return null;
  const faixa = comporEstreito(etapas, retorno);
  return { largo: comporLargo(etapas), mini: comporMini(etapas, faixa), estreito: faixa.svg };
}
