// Testes de interface. Usam o Google Chrome já instalado (channel: 'chrome'),
// então não há download de navegadores nem alteração global da máquina.
// Para usar o Edge: TERENS_NAVEGADOR=msedge npm run test:e2e
import { defineConfig } from '@playwright/test';

const canal = process.env.TERENS_NAVEGADOR ?? 'chrome';

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: { channel: canal, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'celular', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
  ],
  webServer: [
    { command: 'node scripts/construir.mjs --modo previa && node scripts/servir.mjs --modo previa --porta 4173', url: 'http://127.0.0.1:4173/', reuseExistingServer: false, timeout: 60_000 },
    { command: 'node scripts/construir.mjs --modo rascunho && node scripts/servir.mjs --modo rascunho --porta 4174', url: 'http://127.0.0.1:4174/', reuseExistingServer: false, timeout: 60_000 },
  ],
});
