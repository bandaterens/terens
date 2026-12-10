// Publicação no GitHub Pages: o site vive em https://bandaterens.github.io/terens/, um subcaminho.
// Servido aqui em /terens/: todo recurso local precisa carregar (caminhos relativos), com fotos,
// fontes e vídeo funcionando, e a prévia de compartilhamento com o endereço completo.
import { test, expect } from '@playwright/test';
import { prepararPagina } from './apoio.mjs';

const PUBLICACAO = 'http://127.0.0.1:4175/terens/';

test('publicação dentro de /terens/: nenhum recurso local quebrado; fotos, fontes e vídeo funcionam', async ({ page }) => {
  const { erros } = await prepararPagina(page);
  const falhas = [];
  page.on('response', (r) => { if (new URL(r.url()).hostname === '127.0.0.1' && r.status() >= 400) falhas.push(`${r.status()} ${r.url()}`); });
  page.on('requestfailed', (r) => { if (new URL(r.url()).hostname === '127.0.0.1') falhas.push(`falhou ${r.url()}`); });
  await page.goto(PUBLICACAO);
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } });
  // Todas as fotos (menos a da foto ampliada, que só recebe arquivo ao abrir) carregam do subcaminho.
  await page.locator('img:not([data-ampliada-img])').evaluateAll((l) => l.forEach((i) => { i.loading = 'eager'; }));
  await expect.poll(() => page.locator('img:not([data-ampliada-img])').evaluateAll((l) => l.filter((i) => !(i.complete && i.naturalWidth > 0)).map((i) => i.currentSrc || i.src)), { timeout: 30_000 }).toEqual([]);
  expect(await page.locator('img:not([data-ampliada-img])').count()).toBeGreaterThan(30);
  const fontes = await page.evaluate(async () => { await document.fonts.ready; return ['Bebas Neue', 'Archivo'].map((f) => document.fonts.check(`16px "${f}"`)); });
  expect(fontes).toEqual([true, true]);
  for (const href of await page.locator('link[rel~="icon"], link[rel="apple-touch-icon"]').evaluateAll((l) => l.map((x) => x.href))) {
    expect((await page.request.get(href)).status(), href).toBe(200);
  }
  expect((await page.request.get(`${PUBLICACAO}estaticos/compartilhar.jpg`)).status()).toBe(200);
  await page.locator('.player__ouvir').click();
  await expect(page.locator('[data-player] iframe')).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\//);
  expect(falhas).toEqual([]);
  expect(erros.filter((e) => !/youtube|ERR_FAILED|net::/i.test(e))).toEqual([]);
});

test('publicação: prévia de compartilhamento com endereço completo, título e descrição', async ({ page }) => {
  await page.goto(PUBLICACAO);
  const meta = (sel) => page.locator(sel).getAttribute('content');
  await expect(page).toHaveTitle('Banda Teréns');
  expect(await meta('meta[name="description"]')).toBe('Contrate nosso show.');
  expect(await meta('meta[property="og:url"]')).toBe('https://bandaterens.github.io/terens/');
  expect(await meta('meta[property="og:title"]')).toBe('Banda Teréns');
  expect(await meta('meta[property="og:description"]')).toBe('Contrate nosso show.');
  expect(await meta('meta[property="og:image"]')).toBe('https://bandaterens.github.io/terens/estaticos/compartilhar.jpg');
  expect(await meta('meta[property="og:image:width"]')).toBe('1200');
  expect(await meta('meta[property="og:image:height"]')).toBe('630');
  expect(await meta('meta[name="twitter:card"]')).toBe('summary_large_image');
  expect(await meta('meta[name="twitter:image"]')).toBe('https://bandaterens.github.io/terens/estaticos/compartilhar.jpg');
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});
