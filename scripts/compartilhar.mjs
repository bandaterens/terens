// Gera a prévia de compartilhamento e os ícones em src/estaticos/ (versionados):
//   compartilhar.jpg  1200×630, até 300 KB: TERÉNS em amarelo sobre grafite, com a luz amarela da abertura;
//   icone-32.png e icone-180.png: o T de TERÉNS em grafite sobre o amarelo.
// Usa só a fonte local (Bebas Neue, OFL) e o Chrome do Playwright (dependência de desenvolvimento).
//   npm run compartilhar
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const RAIZ = path.resolve(import.meta.dirname, '..');
const destino = path.join(RAIZ, 'src', 'estaticos');
const fonte = fs.readFileSync(path.join(RAIZ, 'src/fontes/bebas-neue/bebas-neue-400.woff2')).toString('base64');
const grao = fs.readFileSync(path.join(destino, 'grao.svg')).toString('base64');
const base = `@font-face { font-family: "Bebas Neue"; src: url(data:font/woff2;base64,${fonte}) format("woff2"); }
  * { margin: 0; box-sizing: border-box; } html, body { width: 100%; height: 100%; }`;

const PREVIA = `<!DOCTYPE html><meta charset="utf-8"><style>${base}
  body { position: relative; overflow: hidden; display: grid; place-items: center;
    background: radial-gradient(60% 75% at 50% 46%, rgb(253 236 0 / .2), transparent 70%),
                radial-gradient(120% 90% at 30% 0%, rgb(253 236 0 / .1), transparent 60%),
                linear-gradient(180deg, #151817, #0F1110); }
  body::before { content: ""; position: absolute; inset: 0; background: url(data:image/svg+xml;base64,${grao}) 0 0 / 200px; opacity: .3; mix-blend-mode: soft-light; }
  body::after { content: ""; position: absolute; inset: 0; background: radial-gradient(80% 75% at 50% 48%, transparent 40%, rgb(0 0 0 / .55) 100%); }
  h1 { position: relative; z-index: 1; font: 400 300px/.82 "Bebas Neue"; letter-spacing: .01em; color: #FDEC00; padding-top: 24px;
    text-shadow: 0 0 60px rgb(253 236 0 / .3), 0 28px 48px rgb(0 0 0 / .6); }
</style><h1>TERÉNS</h1>`;

const ICONE = (lado) => `<!DOCTYPE html><meta charset="utf-8"><style>${base}
  body { display: grid; place-items: center; background: #FDEC00; }
  b { font: 400 ${Math.round(lado * 0.86)}px/1 "Bebas Neue"; color: #353938; padding-top: ${Math.round(lado * 0.08)}px; }
</style><b>T</b>`;


// Remove os blocos APP1 (EXIF/XMP) e APP2 (perfil ICC) do JPEG, sem recodificar: imagem publicada limpa.
export function semMetadadosJpeg(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return buf;
  const partes = [buf.subarray(0, 2)];
  let i = 2;
  while (i + 4 <= buf.length && buf[i] === 0xff) {
    const marca = buf[i + 1];
    if (marca === 0xda) break; // início da imagem comprimida: o resto vai inteiro
    const tamanho = buf.readUInt16BE(i + 2);
    if (marca !== 0xe1 && marca !== 0xe2) partes.push(buf.subarray(i, i + 2 + tamanho));
    i += 2 + tamanho;
  }
  partes.push(buf.subarray(i));
  return Buffer.concat(partes);
}

const nav = await chromium.launch({ channel: 'chrome' });
async function render(html, largura, altura, arquivo, tipo) {
  const pg = await nav.newPage({ viewport: { width: largura, height: altura }, deviceScaleFactor: 1 });
  await pg.setContent(html);
  await pg.evaluate(() => document.fonts.ready);
  const imagem = await pg.screenshot({ type: tipo, ...(tipo === 'jpeg' ? { quality: 86 } : {}) });
  fs.writeFileSync(path.join(destino, arquivo), tipo === 'jpeg' ? semMetadadosJpeg(imagem) : imagem);
  await pg.close();
  const kb = Math.round(fs.statSync(path.join(destino, arquivo)).size / 1024);
  console.log(`  ✓ ${arquivo}: ${largura}×${altura} (${kb} KB)`);
  return kb;
}
const kb = await render(PREVIA, 1200, 630, 'compartilhar.jpg', 'jpeg');
await render(ICONE(180), 180, 180, 'icone-180.png', 'png');
await render(ICONE(32), 32, 32, 'icone-32.png', 'png');
await nav.close();
if (kb > 300) { console.error('compartilhar.jpg acima de 300 KB'); process.exit(1); }
