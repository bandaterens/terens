import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { PREVIA, prepararPagina, RASCUNHO } from './apoio.mjs';

test.describe('prévia: estrutura e carregamento básico', () => {
  test('carrega sem erros de console e sem acessar terceiros', async ({ page }) => {
    const { erros, externos } = await prepararPagina(page);
    const resp = await page.goto(PREVIA);
    expect(resp.status()).toBe(200);
    await page.waitForLoadState('networkidle');
    expect(erros).toEqual([]);
    expect(externos).toEqual([]);
    await expect(page).toHaveTitle(/Teréns/);
  });

  test('marcos semânticos: um h1, main, nav, header, footer', async ({ page }) => {
    await page.goto(PREVIA);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('main#conteudo')).toHaveCount(1);
    // No celular o menu começa fechado atrás do botão "Menu" (T03): fechado, o nav sai da árvore de acessibilidade.
    const botao = page.locator('[data-menu-botao]');
    if (await botao.isVisible()) await botao.click();
    await expect(page.getByRole('navigation', { name: 'Seções' })).toBeVisible();
    await expect(page.locator('header.cabecalho')).toHaveCount(1);
    await expect(page.locator('footer')).toHaveCount(1);
  });

  test('skip link é o primeiro foco e leva ao conteúdo', async ({ page, isMobile }) => {
    test.skip(isMobile, 'teclado físico: verificado no desktop');
    await page.goto(PREVIA);
    await page.keyboard.press('Tab');
    const pular = page.getByRole('link', { name: 'Pular para o conteúdo' });
    await expect(pular).toBeFocused();
    await expect(pular).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.locator('main#conteudo')).toBeFocused();
  });

  test('foco visível em todos os elementos alcançáveis por Tab', async ({ page, isMobile }) => {
    test.skip(isMobile, 'teclado físico: verificado no desktop');
    await page.goto(PREVIA);
    const total = await page.locator('a[href], button:not([hidden]), input, select, textarea').count();
    const semContorno = [];
    for (let i = 0; i < Math.min(total, 60); i++) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => {
        const a = document.activeElement;
        const cs = getComputedStyle(a);
        return { el: a.tagName + ' ' + (a.textContent || a.getAttribute('name') || '').trim().slice(0, 30), largura: parseFloat(cs.outlineWidth), estilo: cs.outlineStyle };
      });
      if (info.el.startsWith('BODY')) break;
      if (!(info.estilo !== 'none' && info.largura >= 2)) semContorno.push(info.el);
    }
    expect(semContorno).toEqual([]);
  });

  for (const largura of [320, 390, 1440]) {
    test(`sem rolagem horizontal e menu inteiro visível em ${largura}px`, async ({ page }) => {
      await page.setViewportSize({ width: largura, height: 800 });
      await page.goto(PREVIA);
      // Em telas estreitas o menu fica atrás do botão "Menu" (T03): abre antes de medir.
      const botao = page.locator('[data-menu-botao]');
      if (await botao.isVisible()) await botao.click();
      const r = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        largura: innerWidth,
        cortados: [...document.querySelectorAll('.navegacao__link')].filter((a) => { const b = a.getBoundingClientRect(); return b.left < 0 || b.right > innerWidth; }).map((a) => a.textContent),
      }));
      expect(r.scroll).toBeLessThanOrEqual(r.largura);
      expect(r.cortados).toEqual([]);
    });
  }

  test('movimento reduzido desliga animações, transições e rolagem suave', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(PREVIA);
    const r = await page.evaluate(() => {
      const els = [...document.querySelectorAll('body *')];
      const comMovimento = els.filter((e) => { const cs = getComputedStyle(e); return parseFloat(cs.transitionDuration) > 0 || (cs.animationName !== 'none' && parseFloat(cs.animationDuration) > 0); }).length;
      return { comMovimento, rolagem: getComputedStyle(document.documentElement).scrollBehavior };
    });
    expect(r.comMovimento).toBe(0);
    expect(r.rolagem).toBe('auto');
  });

  test('axe-core (WCAG 2.2 A/AA) na interface completa (rascunho, com fotos e logo): sem violações automáticas', async ({ page }) => {
    await page.goto(RASCUNHO);
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } scrollTo(0, 0); });
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(r.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} nó(s) ${v.nodes.slice(0, 2).map((n) => n.target).join(' | ')}`)).toEqual([]);
  });

  test('axe-core (WCAG 2.2 A/AA): sem violações automáticas', async ({ page }) => {
    // Ausência de violações automáticas NÃO equivale a aprovação de acessibilidade:
    // leitor de tela, zoom 200% e revisão humana continuam obrigatórios (docs/TESTES.md).
    await page.goto(PREVIA);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    const resumo = r.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} nó(s)`);
    expect(resumo).toEqual([]);
  });
});
