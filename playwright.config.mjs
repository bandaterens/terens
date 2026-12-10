// Testes de interface. Usam o Google Chrome jÃ¡ instalado (channel: 'chrome'),
// entÃ£o nÃ£o hÃ¡ download de navegadores nem alteraÃ§Ã£o global da mÃ¡quina.
// Para usar o Edge: TERENS_NAVEGADOR=msedge npm run test:e2e
import { defineConfig } from '@playwright/test';

const canal = process.env.TERENS_NAVEGADOR ?? 'chrome';

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  timeout: 60_000, // páginas com 30 fotos: nesta máquina de 4 núcleos o carregamento pode passar de 30 s
  forbidOnly: true,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: { channel: canal, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'celular', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
  ],
  webServer: [
    { command: 'node scripts/construir.mjs --modo previa && node scripts/servir.mjs --modo previa --porta 4173 --so-computador', url: 'http://127.0.0.1:4173/', reuseExistingServer: false, timeout: 60_000 },
    { command: 'node scripts/construir.mjs --modo rascunho && node scripts/servir.mjs --modo rascunho --porta 4174 --so-computador', url: 'http://127.0.0.1:4174/', reuseExistingServer: false, timeout: 60_000 },
    // Publicação dentro de /terens/, como no GitHub Pages.
    { command: 'node scripts/construir.mjs --modo publicacao && node scripts/servir.mjs --modo publicacao --porta 4175 --so-computador --base /terens/', url: 'http://127.0.0.1:4175/terens/', reuseExistingServer: false, timeout: 60_000 },
  ],
});
