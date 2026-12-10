// Capturas das seções em cada direção do rascunho (T03/T04): abertura, banda, galeria, nome, ouvir,
// shows, contato e página inteira, em 1440 e 390 px.
// Ferramenta de desenvolvimento (Chrome instalado, via Playwright), servidor só em 127.0.0.1.
//   node scripts/capturas-estudos.mjs [--destino <pasta>] [--direcoes ac]   (padrão: saida/capturas/estudos)
// Nomes: <DIREÇÃO>-<seção>-<largura>.png, por exemplo A-abertura-1440.png, AC-galeria-390.png.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { construir } from './construir.mjs';

const RAIZ = path.resolve(import.meta.dirname, '..');
const i = process.argv.indexOf('--destino');
const destino = path.resolve(i > 0 ? process.argv[i + 1] : path.join(RAIZ, 'saida', 'capturas', 'estudos'));
fs.mkdirSync(destino, { recursive: true });
const porta = 4193;
construir({ modo: 'rascunho', silencioso: true });
const servidor = spawn(process.execPath, [path.join(RAIZ, 'scripts', 'servir.mjs'), '--modo', 'rascunho', '--porta', String(porta)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));

const SECOES = { banda: '#banda', galeria: '#fotos', nome: '#nome', ouvir: '#ouvir', shows: '#shows', contato: '#contato' };
const i2 = process.argv.indexOf('--direcoes');
const direcoes = i2 > 0 ? process.argv[i2 + 1].split(',') : JSON.parse(fs.readFileSync(path.join(RAIZ, 'conteudo', 'site.json'), 'utf8')).direcao.estudos;
const pedidos = [];
for (const largura of [1440, 390]) for (const secao of ['abertura', ...Object.keys(SECOES), 'inteira']) pedidos.push([secao, largura]);
const navegador = await chromium.launch({ channel: process.env.TERENS_NAVEGADOR ?? 'chrome' });
const feitos = [];
try {
  for (const direcao of direcoes) {
    for (const [secao, largura] of pedidos) {
      const movel = largura < 768;
      const ctx = await navegador.newContext({ viewport: { width: largura, height: movel ? 844 : 900 }, isMobile: movel, hasTouch: movel, deviceScaleFactor: 1 });
      const pg = await ctx.newPage();
      await pg.route((u) => new URL(u).hostname !== '127.0.0.1', (r) => r.abort());
      await pg.goto(`http://127.0.0.1:${porta}/?direcao=${direcao}`, { waitUntil: 'networkidle' });
      // Esconde o painel do seletor na captura (ele só existe no rascunho).
      await pg.evaluate(() => { const s = document.querySelector('[data-seletor-direcao]'); if (s) s.hidden = true; });
      if (secao !== 'abertura') await pg.evaluate(() => { for (const el of document.querySelectorAll('.faixa-rascunho, .cabecalho')) el.style.position = 'static'; });
      const nome = `${direcao.toUpperCase()}-${secao}-${largura}.png`;
      if (secao === 'abertura') {
        await pg.waitForTimeout(2400); // revelação circular termina
        await pg.screenshot({ path: path.join(destino, nome) });
      } else if (secao === 'inteira') {
        await pg.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } scrollTo(0, 0); });
        await pg.waitForTimeout(1600);
        await pg.screenshot({ path: path.join(destino, nome), fullPage: true });
      } else {
        const sel = SECOES[secao];
        if (!(await pg.locator(sel).count())) { await ctx.close(); continue; }
        await pg.locator(sel).scrollIntoViewIfNeeded();
        await pg.evaluate((s) => { const el = document.querySelector(s); scrollTo(0, el.getBoundingClientRect().top + scrollY - 60); }, sel);
        await pg.waitForTimeout(1800);
        await pg.locator(sel).screenshot({ path: path.join(destino, nome) });
      }
      feitos.push(nome);
      await ctx.close();
    }
  }
} finally {
  await navegador.close();
  servidor.kill();
}
console.log(`${feitos.length} capturas em ${destino}`);
