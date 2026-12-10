import { test, expect } from '@playwright/test';
import { PREVIA, RASCUNHO, prepararPagina } from './apoio.mjs';

test('player: nada toca sozinho; o iframe youtube-nocookie só vem com o clique em Ouvir', async ({ page }) => {
  const { externos } = await prepararPagina(page);
  await page.goto(PREVIA);
  await expect(page.locator('[data-player] iframe')).toHaveCount(0);
  await expect(page.locator('.musica__titulo')).toHaveText('Aqui (um milhão de janelas)');
  await page.waitForTimeout(1500);
  expect(externos).toEqual([]);
  await page.locator('.player__ouvir').click();
  await expect(page.locator('[data-player] iframe')).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\/cRzBcLBtPjI\?/);
  await page.locator('.faixa', { hasText: 'Minas Gerais' }).click();
  await expect(page.locator('[data-player] iframe')).toHaveAttribute('src', /embed\/Npuv47Q_D_0\?/);
  await expect(page.locator('.musica__titulo')).toHaveText('Minas Gerais');
  await expect(page.locator('.faixa', { hasText: 'Minas Gerais' })).toHaveAttribute('aria-current', 'true');
});

test('"Ouvir" da abertura desce até a música e começa o vídeo', async ({ page }) => {
  await prepararPagina(page);
  await page.goto(PREVIA);
  await page.locator('.abertura [data-ouvir]').click();
  await expect(page.locator('[data-player] iframe')).toHaveAttribute('src', /embed\/cRzBcLBtPjI\?autoplay=1/);
  await expect(page.locator('#musica')).toBeInViewport();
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

test('prévia: fotos liberadas aparecem; nada pendente, interno ou com o número à vista', async ({ page }) => {
  await page.goto(PREVIA);
  await expect(page.locator('.pendente, .faixa-rascunho')).toHaveCount(0);
  await expect(page.locator('.janela')).toHaveCount(29);
  await expect(page.getByText('Espaço Goma')).toHaveCount(1); // aprovado em 10/12/2026
  await expect(page.locator('a[href*="facebook.com"]')).toHaveCount(0); // item "fora"
  await expect(page.getByText(/99857/)).toHaveCount(0);
  await expect(page.getByText(/Um milhão de janelas/)).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test('fachada: janelas acendem ao entrar na tela; toque abre a foto inteira; setas e Esc', async ({ page, isMobile }) => {
  const { erros } = await prepararPagina(page);
  await page.goto(PREVIA);
  const primeira = page.locator('.janela').first();
  await expect(primeira).not.toHaveClass(/janela--acesa/); // ainda fora da tela: apagada
  await page.locator('#fotos').scrollIntoViewIfNeeded();
  await expect(primeira).toHaveClass(/janela--acesa/);
  // Proporção original: a janela tem a proporção do arquivo.
  await expect.poll(() => page.locator('.janela__img').first().evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
  const r = await page.locator('.janela__img').first().evaluate((i) => ({ tela: i.clientWidth / i.clientHeight, arquivo: i.naturalWidth / i.naturalHeight }));
  expect(Math.abs(r.tela - r.arquivo)).toBeLessThan(0.02);
  expect(await page.locator('.janela__img:not([alt]), .janela__img[alt=""]').count()).toBe(0);
  await primeira.locator('a').click();
  const dialogo = page.locator('[data-ampliada]');
  await expect(dialogo).toBeVisible();
  expect(await page.locator('[data-ampliada-img]').evaluate((i) => getComputedStyle(i).objectFit)).toBe('contain');
  await expect(page.locator('[data-ampliada-posicao]')).toHaveText('Foto 1 de 29'); // só para leitores de tela
  await expect(page.locator('[data-ampliada-posicao]')).toHaveClass(/visualmente-oculto/);
  if (!isMobile) {
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-ampliada-posicao]')).toHaveText('Foto 2 de 29');
    await page.keyboard.press('Escape');
  } else {
    await page.locator('[data-fechar]').click();
  }
  await expect(dialogo).toBeHidden();
  expect(erros).toEqual([]);
});

test('fachada: setas do teclado, botões e arraste com o mouse movem para o lado', async ({ page, isMobile }) => {
  test.skip(isMobile, 'teclado físico e mouse: perfil desktop');
  await page.goto(PREVIA);
  const fachada = page.locator('[data-fachada]');
  await fachada.scrollIntoViewIfNeeded();
  const pos = () => fachada.evaluate((f) => f.scrollLeft);
  await fachada.focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(pos).toBeGreaterThan(100);
  const a = await pos();
  await page.locator('[data-fachada-proxima]').click();
  await expect.poll(pos).toBeGreaterThan(a + 100);
  await page.waitForTimeout(800); // deixa a rolagem suave do botão terminar
  const b = await pos();
  const caixa = await fachada.boundingBox();
  await page.mouse.move(caixa.x + caixa.width * .2, caixa.y + caixa.height / 2);
  await page.mouse.down();
  await page.mouse.move(caixa.x + caixa.width * .7, caixa.y + caixa.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect.poll(pos).toBeLessThan(b - 100);
  await expect(page.locator('[data-ampliada]')).toBeHidden(); // arrastar não abre a foto
});

test('abertura sem foto: TERÉNS no centro, um nome por vez, botões Ouvir e Chamar para tocar', async ({ page }) => {
  await page.goto(PREVIA);
  await expect(page.locator('.abertura img:not(.abertura__logo)')).toHaveCount(0);
  await expect(page.locator('.abertura h1')).toBeVisible();
  await expect(page.locator('.abertura .botao')).toHaveText(['Ouvir', 'Chamar para tocar']);
  await expect(page.locator('.cabecalho__marca')).toBeHidden(); // o nome grande está à vista
  await page.locator('#banda').scrollIntoViewIfNeeded();
  const estreito = (page.viewportSize()?.width ?? 0) < 432;
  if (!estreito) await expect(page.locator('.cabecalho__marca')).toBeVisible();
  // Nenhum texto dentro das janelas.
  const textos = await page.locator('.janela').evaluateAll((l) => l.map((i) => i.innerText.trim()).filter(Boolean));
  expect(textos).toEqual([]);
});

test('por onde já passamos: a estrada acende as paradas conforme desce; o pedido é a última parada', async ({ page }) => {
  await page.goto(PREVIA);
  const paradas = page.locator('#shows .parada');
  await expect(page.locator('#shows .jornada__estrada')).toHaveCount(1);
  await expect(page.locator('#shows .parada__nome').first()).toHaveText('Sideral Café');
  await expect(paradas.first()).toHaveClass(/parada--acesa/); // ponto de partida
  await expect(paradas.nth(1)).not.toHaveClass(/parada--acesa/); // ainda longe: estrada por desenhar
  await page.locator('#pedido').scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect(paradas.last()).toHaveClass(/parada--acesa/);
  expect(await paradas.evaluateAll((l) => l.every((p) => p.classList.contains('parada--acesa')))).toBe(true);
  await expect(paradas.last()).toHaveClass(/parada--pedido/);
});

test('movimento reduzido: arcos e paradas todos acesos e parados', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(PREVIA);
  expect(await page.locator('#shows .parada').evaluateAll((l) => l.every((p) => p.classList.contains('parada--acesa')))).toBe(true);
  await expect(page.locator('#fotos.fachada-noturna')).toHaveCount(0);
  expect(await page.locator('.estrada__luz').evaluate((p) => parseFloat(getComputedStyle(p).strokeDashoffset))).toBeLessThan(1);
});
