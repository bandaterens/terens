// Estrada de Shows (10/12/2026): a cartografia da trajetória. Confere o percurso aprovado (22 registros,
// cinco cidades, do Sideral à Frobraz), a luz que acende conforme a página desce, o movimento reduzido,
// o pedido depois da jornada (não é parada) e, de 320 a 1440 px, que nomes e estrada não se sobrepõem,
// que nada sai do desenho e que não há rolagem horizontal.
import { test, expect } from '@playwright/test';
import { PREVIA } from './apoio.mjs';

const PERCURSO = [
  ['Brazópolis, MG', ['Sideral', 'Central Bar', 'Cervejaria Seu Bento', 'Bar do Dito Kavick', 'Brothers Adega', 'Sítio Colibri', 'Carnabraz', 'Afrobraz', 'Festival Romeu e Julieta', 'Food Fest', 'Música na Praça', 'Praça Matriz', 'Lar da Criança']],
  ['Santa Rita do Sapucaí, MG', ['Picoos Bar']],
  ['Itajubá, MG', ['Espaço Goma', 'Jybaa', 'VIZZ Festival']],
  ['São Bento do Sapucaí, SP', ['Bar do Tião', 'Bloco na Barra', 'Réveillon de São Bento']],
  ['Paraisópolis, MG', ['Loja do Alemão']],
  ['Retorno a Brazópolis, MG', ['Frobraz']],
];

// Mapa visível na largura atual (o do computador ou a faixa do celular).
const visivel = (page) => page.locator('[data-mapa="largo"], [data-mapa="estreito"]').locator('visible=true');

test('percurso aprovado: cinco cidades, 22 registros, do Sideral à Frobraz, agrupados por cidade', async ({ page }) => {
  await page.goto(PREVIA);
  const etapas = await page.locator('.percurso__etapa').evaluateAll((l) => l.map((e) => [e.querySelector('h3').textContent, [...e.querySelectorAll('li')].map((p) => p.textContent)]));
  expect(etapas).toEqual(PERCURSO);
  expect(new Set(etapas.map(([c]) => c.replace('Retorno a ', ''))).size).toBe(5);
  expect(etapas.flatMap(([, p]) => p)).toHaveLength(22);
  await expect(page.getByText('Tarta')).toHaveCount(0);
  // Os dois desenhos trazem as mesmas 22 paradas, na mesma ordem.
  for (const m of ['largo', 'estreito']) {
    const ids = await page.locator(`[data-mapa="${m}"] .mapa__parada`).evaluateAll((l) => l.map((g) => g.dataset.id));
    expect(ids).toHaveLength(22);
    expect(ids[0]).toBe('sideral');
    expect(ids.at(-1)).toBe('frobraz');
  }
  // A lista é para leitores de tela; os desenhos são decoração (escondidos deles).
  await expect(page.locator('[data-mapa]')).toHaveCount(3);
  for (const svg of await page.locator('[data-mapa]').all()) await expect(svg).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('#shows h2')).toHaveText('Por onde já passamos');
});

test('a luz percorre a estrada conforme a página desce; o pedido vem depois e não é parada', async ({ page }) => {
  await page.goto(PREVIA);
  const mapa = visivel(page);
  const paradas = mapa.locator('.mapa__parada');
  await expect(paradas.first()).toHaveClass(/acesa/); // o Sideral já começa aceso
  await expect(paradas.nth(1)).not.toHaveClass(/acesa/); // ainda longe: estrada por desenhar
  const meio = await mapa.evaluate((s) => s.getBoundingClientRect().top + scrollY + s.getBoundingClientRect().height * 0.45 - innerHeight * 0.6);
  await page.evaluate((y) => scrollTo(0, y), meio);
  await expect.poll(() => paradas.evaluateAll((l) => l.filter((p) => p.classList.contains('acesa')).length)).toBeGreaterThan(3);
  const parcial = await paradas.evaluateAll((l) => l.map((p) => p.classList.contains('acesa')));
  expect(parcial.at(-1)).toBe(false); // a Frobraz ainda não
  expect(parcial.indexOf(false)).toBe(parcial.lastIndexOf(true) + 1); // acende em ordem, sem pular
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect(paradas.last()).toHaveClass(/acesa/);
  expect(await paradas.evaluateAll((l) => l.every((p) => p.classList.contains('acesa')))).toBe(true);
  // O pedido fica depois da jornada, fora do desenho e sem ponto de parada.
  await expect(page.locator('.jornada #pedido, .mapa__parada #pedido')).toHaveCount(0);
  const [fimMapa, inicioPedido] = await Promise.all([mapa.evaluate((s) => s.getBoundingClientRect().bottom), page.locator('#pedido').evaluate((f) => f.getBoundingClientRect().top)]);
  expect(inicioPedido).toBeGreaterThan(fimMapa);
});

test('movimento reduzido: estrada inteira, arcos e paradas todos acesos e parados', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(PREVIA);
  for (const m of await page.locator('[data-mapa]').all()) {
    expect(await m.locator('.mapa__parada').evaluateAll((l) => l.every((p) => p.classList.contains('acesa')))).toBe(true);
    expect(await m.locator('.estrada__luz').evaluate((p) => parseFloat(getComputedStyle(p).strokeDashoffset))).toBeLessThan(0.001);
  }
  await expect(page.locator('#fotos.fachada-noturna')).toHaveCount(0);
});

test('de 320 a 1440 px: nomes e estrada sem sobreposição, tudo dentro do desenho, sem rolagem horizontal', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'varre as larguras uma vez só');
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const largura of [320, 360, 390, 430, 600, 768, 900, 959, 960, 1024, 1280, 1366, 1440]) {
    await page.setViewportSize({ width: largura, height: 900 });
    await page.goto(PREVIA);
    await page.evaluate(() => document.fonts.ready);
    const r = await page.evaluate(() => {
      const problemas = [];
      const mapas = [...document.querySelectorAll('[data-mapa]')].filter((s) => s.getBoundingClientRect().height > 0);
      for (const s of mapas) {
        const caixa = s.getBoundingClientRect();
        const textos = [...s.querySelectorAll('text')].map((t) => ({ t: t.textContent, r: t.getBoundingClientRect() }));
        const path = s.querySelector('.estrada__trilho');
        const m = s.getScreenCTM();
        const total = path.getTotalLength();
        const pts = [];
        for (let d = 0; d <= total; d += 1.5) { const p = path.getPointAtLength(d).matrixTransform(m); pts.push([p.x, p.y]); }
        const cruza = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        for (let i = 0; i < textos.length; i++) for (let j = i + 1; j < textos.length; j++) if (cruza(textos[i].r, textos[j].r)) problemas.push(`${s.dataset.mapa}: "${textos[i].t}" x "${textos[j].t}"`);
        for (const { t, r } of textos) {
          if (pts.some(([x, y]) => x > r.left - 1 && x < r.right + 1 && y > r.top - 1 && y < r.bottom + 1)) problemas.push(`${s.dataset.mapa}: estrada sobre "${t}"`);
          if (r.left < caixa.left - 1 || r.right > caixa.right + 1 || r.left < 0 || r.right > innerWidth) problemas.push(`${s.dataset.mapa}: "${t}" fora do desenho`);
        }
      }
      const nomes = mapas.flatMap((s) => [...s.querySelectorAll('.mapa__nome')]).map((t) => t.getBoundingClientRect().height);
      return { mapas: mapas.map((s) => s.dataset.mapa), problemas, horizontal: document.documentElement.scrollWidth - innerWidth, menorNome: Math.min(...nomes) };
    });
    expect(r.horizontal, `${largura}px: rolagem horizontal`).toBeLessThanOrEqual(0);
    expect(r.problemas, `${largura}px`).toEqual([]);
    expect(r.mapas, `${largura}px`).toEqual(largura >= 960 ? ['largo'] : ['mini', 'estreito']);
    expect(r.menorNome, `${largura}px: nomes legíveis`).toBeGreaterThanOrEqual(13); // altura da linha ≥ 13 px
  }
});
