import { test, expect } from '@playwright/test';
import { PREVIA, RASCUNHO, prepararPagina } from './apoio.mjs';

test('player: troca para iframe youtube-nocookie só após o clique', async ({ page }) => {
  const { externos } = await prepararPagina(page);
  await page.goto(PREVIA);
  await expect(page.locator('[data-player] iframe')).toHaveCount(0);
  expect(externos).toEqual([]);
  await page.locator('.faixa').nth(2).click();
  const iframe = page.locator('[data-player] iframe');
  await expect(iframe).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\/Npuv47Q_D_0\?/);
  await expect(page.locator('.faixa').nth(2)).toHaveAttribute('aria-current', 'true');
});

test('contato: monta a mensagem natural e abre a conversa do WhatsApp, sem enviar nada', async ({ page, context }) => {
  const { externos } = await prepararPagina(page);
  await context.route((u) => u.hostname !== '127.0.0.1', (r) => r.abort()); // vale também para a aba nova
  await page.goto(PREVIA);
  const form = page.locator('[data-pedido]');
  await expect(form).toBeVisible();
  await expect(form.locator('select, [name="tipo"]')).toHaveCount(0);
  const enviar = form.locator('[data-pedido-enviar]');
  await enviar.click(); // sem nome: o clique é bloqueado
  await expect(form.locator('[data-pedido-erro]')).toHaveText(/Escreva seu nome/);
  await expect(form.locator('input[name="nome"]')).toBeFocused();
  await form.locator('input[name="nome"]').fill('Teste <b>&"');
  await form.locator('input[name="data"]').fill('2027-03-20');
  await form.locator('input[name="cidade"]').fill('Brazópolis (MG)');
  await form.locator('textarea[name="detalhes"]').fill('Aniversário.');
  // A aba nova tenta abrir o WhatsApp; o pedido é registrado e abortado (nenhum acesso real, nada enviado).
  const [aba, pedido] = await Promise.all([page.waitForEvent('popup'), context.waitForEvent('request', (r) => r.url().startsWith('https://wa.me/')), enviar.click()]);
  const url = new URL(pedido.url());
  expect(url.origin + url.pathname).toBe('https://wa.me/5535998579312');
  expect(url.searchParams.get('text')).toBe('Olá! Meu nome é Teste <b>&". Vi o site da Teréns e queria conversar sobre um show em Brazópolis (MG), no dia 20/03/2027.\n\nAniversário.');
  await aba.close();
  expect(externos).toEqual([]); // a página não acessou nada externo; a aba do WhatsApp foi bloqueada no teste
});

test('prévia não contém itens pendentes nem fotos sem autorização', async ({ page }) => {
  await page.goto(PREVIA);
  await expect(page.locator('.pendente')).toHaveCount(0);
  await expect(page.locator('img[src^="img/"]')).toHaveCount(0);
  await expect(page.locator('#fotos')).toHaveCount(0);
  await expect(page.getByText('Espaço Goma')).toHaveCount(0);
  await expect(page.getByText(/99857/)).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test('rascunho: faixa de aviso, pendências marcadas e book com foto ampliada', async ({ page, isMobile }) => {
  const { erros } = await prepararPagina(page);
  await page.goto(RASCUNHO);
  await expect(page.locator('.faixa-rascunho')).toBeVisible();
  expect(await page.locator('.pendente').count()).toBeGreaterThan(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(page.locator('.galeria__item')).toHaveCount(22);
  await expect(page.locator('[data-filtro], .filtros, .galeria__legenda')).toHaveCount(0);
  // Todas as fotos mantêm o texto alternativo.
  expect(await page.locator('.galeria__img:not([alt]), .galeria__img[alt=""]').count()).toBe(0);
  const contador = page.locator('[data-carrossel-contador]');
  await page.locator('#fotos').scrollIntoViewIfNeeded();
  const inicial = await contador.textContent();
  await page.locator('[data-carrossel-proxima]').click();
  await expect(contador).not.toHaveText(inicial);
  await page.locator('.galeria__item--centro a').click();
  const dialogo = page.locator('[data-ampliada]');
  await expect(dialogo).toBeVisible();
  await expect(page.locator('[data-ampliada-legenda]')).toHaveText(/\d+ de 22/);
  // Foto inteira: object-fit contain na versão grande.
  expect(await page.locator('[data-ampliada-img]').evaluate((i) => getComputedStyle(i).objectFit)).toBe('contain');
  if (!isMobile) {
    const antes = await page.locator('[data-ampliada-legenda]').textContent();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-ampliada-legenda]')).not.toHaveText(antes);
    await page.keyboard.press('Escape');
  } else {
    await page.locator('[data-fechar]').click();
  }
  await expect(dialogo).toBeHidden();
  expect(erros).toEqual([]);
});

test('book: teclado (setas) e arraste com o mouse movem as fotos', async ({ page, isMobile }) => {
  test.skip(isMobile, 'teclado físico e mouse: perfil desktop');
  await page.goto(RASCUNHO);
  const lista = page.locator('[data-galeria]');
  const contador = page.locator('[data-carrossel-contador]');
  await lista.scrollIntoViewIfNeeded();
  await lista.focus();
  const a = await contador.textContent();
  await page.keyboard.press('ArrowRight');
  await expect(contador).not.toHaveText(a);
  const b = await contador.textContent();
  const caixa = await lista.boundingBox();
  await page.mouse.move(caixa.x + caixa.width * .7, caixa.y + caixa.height / 2);
  await page.mouse.down();
  await page.mouse.move(caixa.x + caixa.width * .2, caixa.y + caixa.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(contador).not.toHaveText(b);
  await expect(page.locator('[data-ampliada]')).toBeHidden(); // arrastar não abre a foto
});
