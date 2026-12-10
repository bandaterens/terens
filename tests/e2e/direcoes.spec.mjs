// T03/T04: direção visual aprovada (A+C), no rascunho local. Testes pedidos na missão:
// rolagem horizontal, requisições externas e movimento reduzido, em cada direção.
import { test, expect } from '@playwright/test';
import { RASCUNHO, prepararPagina } from './apoio.mjs';

const DIRECOES = ['ac']; // A descartada no ajuste T04
const LARGURAS = [320, 360, 390, 768, 1366, 1440];

for (const d of DIRECOES) {
  test.describe(`direção ${d.toUpperCase()}`, () => {
    test('aplica a direção (uma só aprovada: sem seletor)', async ({ page }) => {
      await page.goto(`${RASCUNHO}?direcao=${d}`);
      await expect(page.locator('html')).toHaveAttribute('data-direcao', d);
      await expect(page.locator('[data-seletor-direcao]')).toHaveCount(0);
    });

    test('sem rolagem horizontal em 320, 360, 390, 768, 1366 e 1440 px', async ({ page }) => {
      const excessos = [];
      await page.goto(`${RASCUNHO}?direcao=${d}`);
      for (const largura of LARGURAS) {
        await page.setViewportSize({ width: largura, height: 800 });
        await page.waitForTimeout(150);
        const r = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, w: innerWidth }));
        if (r.s > r.w) excessos.push(`${largura}px: ${r.s} > ${r.w}`);
      }
      expect(excessos).toEqual([]);
    });

    test('nenhuma requisição externa no carregamento inicial', async ({ page }) => {
      const { erros, externos } = await prepararPagina(page);
      await page.goto(`${RASCUNHO}?direcao=${d}`, { waitUntil: 'networkidle' });
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } });
      await page.waitForLoadState('networkidle');
      expect(externos).toEqual([]);
      expect(erros).toEqual([]);
    });

    test('com prefers-reduced-motion, nenhuma animação', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`${RASCUNHO}?direcao=${d}`);
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } });
      const r = await page.evaluate(() => {
        const comMovimento = [...document.querySelectorAll('body *')].filter((e) => {
          const cs = getComputedStyle(e);
          return parseFloat(cs.transitionDuration) > 0 || (cs.animationName !== 'none' && parseFloat(cs.animationDuration) > 0);
        }).map((e) => e.className);
        const rodando = document.getAnimations().filter((a) => a.playState === 'running').length;
        // Nada pode ficar escondido à espera de uma animação.
        const escondidos = [...document.querySelectorAll('.abertura__foto, .banda__moldura')].filter((e) => getComputedStyle(e).clipPath.startsWith('circle(0'));
        return { comMovimento, rodando, escondidos: escondidos.length };
      });
      expect(r).toEqual({ comMovimento: [], rodando: 0, escondidos: 0 });
    });
  });
}

test('menu fixo de vidro: Música, Registros, Banda e Shows sempre à vista no celular, marcando a seção atual', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(RASCUNHO);
  const menu = page.locator('.cabecalho');
  await expect(menu).toHaveCSS('position', 'fixed');
  await expect(page.locator('.navegacao__link')).toHaveText(['Música', 'Registros', 'Banda', 'Shows']);
  for (const l of await page.locator('.navegacao__link').all()) await expect(l).toBeInViewport();
  await page.locator('#banda').scrollIntoViewIfNeeded();
  await expect(page.locator('.navegacao__link[href="#banda"]')).toHaveAttribute('aria-current', 'true');
  await expect(menu).toBeInViewport();
});
