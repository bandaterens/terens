// Capturas de tela da prévia e do rascunho (desktop e celular) em saida/capturas/.
// Ferramenta de desenvolvimento: usa o Chrome instalado via Playwright.
//   npm run capturas
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { construir } from './construir.mjs';

const RAIZ = path.resolve(import.meta.dirname, '..');
const destino = path.join(RAIZ, 'saida', 'capturas');
fs.mkdirSync(destino, { recursive: true });
const alvos = [['previa', 4191], ['rascunho', 4192]];
const servidores = [];
for (const [modo, porta] of alvos) {
  construir({ modo, silencioso: true });
  servidores.push(spawn(process.execPath, [path.join(RAIZ, 'scripts', 'servir.mjs'), '--modo', modo, '--porta', String(porta)], { stdio: 'ignore' }));
}
await new Promise((r) => setTimeout(r, 800));
const navegador = await chromium.launch({ channel: process.env.TERENS_NAVEGADOR ?? 'chrome' });
try {
  for (const [modo, porta] of alvos) {
    for (const [nome, vp, movel] of [['desktop', { width: 1440, height: 900 }, false], ['celular', { width: 390, height: 844 }, true]]) {
      const ctx = await navegador.newContext({ viewport: vp, isMobile: movel, hasTouch: movel, deviceScaleFactor: 1, reducedMotion: 'reduce' });
      const pg = await ctx.newPage();
      await pg.route((u) => u.hostname !== '127.0.0.1', (r) => r.abort());
      await pg.goto(`http://127.0.0.1:${porta}/`, { waitUntil: 'networkidle' });
      await pg.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); });
      await pg.waitForTimeout(400);
      await pg.screenshot({ path: path.join(destino, `${modo}-${nome}-topo.png`) });
      await pg.screenshot({ path: path.join(destino, `${modo}-${nome}-inteira.png`), fullPage: true });
      await ctx.close();
    }
  }
} finally {
  await navegador.close();
  for (const s of servidores) s.kill();
}
console.log(`capturas em ${path.relative(RAIZ, destino)}`);
