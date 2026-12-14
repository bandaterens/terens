// Estrada de Shows: dados, agrupamento por cidade e composição separados; o desenho segue as direções
// reais entre as cidades e cobre todas as paradas do percurso aprovado.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GEO, etapasDoPercurso, cartografia, quebrar } from '../../src/secoes/cartografia.mjs';

const lugares = JSON.parse(fs.readFileSync(new URL('../../conteudo/lugares.json', import.meta.url), 'utf8'));

test('dados: 21 registros aprovados, cada um numa das cinco cidades; Tarta fora', () => {
  assert.equal(lugares.lista.length, 21);
  assert.equal(lugares.cidades.length, 5);
  const cidades = new Set(lugares.cidades.map((c) => c.id));
  for (const l of lugares.lista) {
    assert.equal(l.status, 'aprovado', l.id);
    assert.ok(cidades.has(l.cidade), `${l.id}: cidade ${l.cidade}`);
  }
  assert.ok(!lugares.lista.some((l) => /tarta/i.test(`${l.id} ${l.nome}`)));
  // Em São Bento, o evento é o Revelando São Bento (correção de 14/12/2026), e não um réveillon.
  assert.equal(lugares.lista.find((l) => l.id === 'revelando-sao-bento')?.nome, 'Revelando São Bento');
  assert.ok(!lugares.lista.some((l) => /r[eé]veillon/i.test(`${l.id} ${l.nome}`)));
  assert.equal(lugares.lista[0].id, 'sideral');
  assert.equal(lugares.lista.at(-1).id, 'afrobraz');
  // AfroBraz é um único evento (correção de 10/12/2026): aparece uma vez só, no fim; "Frobraz" não existe.
  assert.deepEqual(lugares.lista.filter((l) => /afro\s*braz/i.test(l.nome)).map((l) => l.nome), ['AfroBraz']);
  assert.ok(!lugares.lista.some((l) => /^frobraz$/i.test(l.nome) || l.id === 'frobraz'));
  for (const c of lugares.cidades) assert.ok(GEO[c.id], `referência geográfica de ${c.id}`);
});

test('agrupamento: seis etapas (cinco cidades e o retorno a Brazópolis), paradas na ordem', () => {
  const etapas = etapasDoPercurso(lugares.lista, lugares.cidades);
  assert.deepEqual(etapas.map((e) => [e.cidade.id, e.paradas.length, e.retorno]), [
    ['brazopolis', 12, false], ['santa-rita', 1, false], ['itajuba', 3, false],
    ['sao-bento', 3, false], ['paraisopolis', 1, false], ['brazopolis', 1, true],
  ]);
  // Sem a cidade aprovada, as paradas dela saem junto.
  const semItajuba = etapasDoPercurso(lugares.lista, lugares.cidades.filter((c) => c.id !== 'itajuba'));
  assert.equal(semItajuba.flatMap((e) => e.paradas).length, 18);
});

test('composição: os três desenhos cobrem todas as paradas; a luz vai do Sideral (0) ao AfroBraz (1)', () => {
  const m = cartografia(etapasDoPercurso(lugares.lista, lugares.cidades), { retorno: 'Retorno a' });
  for (const tipo of ['largo', 'estreito']) {
    const svg = String(m[tipo]);
    const ls = [...svg.matchAll(/class="mapa__parada[^"]*" data-l="([\d.]+)" data-t="[\d.]+" data-id="([^"]+)"/g)];
    assert.equal(ls.length, 21, tipo);
    assert.deepEqual(ls.map((x) => x[2]), lugares.lista.map((l) => l.id), tipo);
    const l = ls.map((x) => Number(x[1]));
    assert.equal(l[0], 0);
    assert.equal(l.at(-1), 1);
    assert.ok(l.every((v, i) => i === 0 || v > l[i - 1]), `${tipo}: a estrada passa pelas paradas em ordem`);
    assert.match(svg, /aria-hidden="true"/);
    assert.ok(!/<image|href=|url\(/.test(svg), `${tipo}: só linhas, pontos e tipografia`);
  }
  assert.match(String(m.estreito), /Retorno a/);
  assert.equal(quebrar('Festival Romeu e Julieta').length, 2);
});

test('direções: no mapa do computador, cada cidade fica para o lado em que realmente está', () => {
  const svg = String(cartografia(etapasDoPercurso(lugares.lista, lugares.cidades)).largo);
  const pos = Object.fromEntries([...svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)"[^>]*\/><text[^>]*>(?:<tspan[^>]*>[^<]*<\/tspan>)+<\/text><\/g>/g)].map((x, i) => [lugares.lista[i].id, [Number(x[1]), Number(x[2])]]));
  const centro = (cid) => {
    const ps = lugares.lista.filter((l) => l.cidade === cid && l !== lugares.lista.at(-1)).map((l) => pos[l.id]);
    return [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length];
  };
  const rumo = ([dx, dy]) => ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360; // 0 = norte, 90 = leste
  const ids = Object.keys(GEO);
  for (const a of ids) for (const b of ids) {
    if (a >= b) continue;
    const real = rumo([(GEO[b].lon - GEO[a].lon) * Math.cos((22.47 * Math.PI) / 180), GEO[b].lat - GEO[a].lat]);
    const [xa, ya] = centro(a), [xb, yb] = centro(b);
    const desenhado = rumo([xb - xa, ya - yb]);
    const diferenca = Math.abs(((desenhado - real + 540) % 360) - 180);
    assert.ok(diferenca <= 35, `${a} → ${b}: rumo real ${real.toFixed(0)}°, desenhado ${desenhado.toFixed(0)}°`);
  }
});
