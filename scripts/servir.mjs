// Servidor local mínimo, sem dependências, para ver o site no computador e no celular de casa.
//   npm.cmd run ver            (compila a prévia e serve; PowerShell)
//   node scripts/servir.mjs [--modo previa] [--porta 4173] [--so-computador] [--base /terens/]
// --base serve o site dentro de um subcaminho, como no GitHub Pages (bandaterens.github.io/terens/).
// Escuta em dois endereços, nunca em 0.0.0.0:
//   - 127.0.0.1 (este computador);
//   - o IPv4 privado da rede de casa (192.168.x, 10.x, 172.16–31.x), para o celular no mesmo Wi-Fi.
// Sem chave (missão artística, 10/12/2026), mas recusa qualquer cliente que não seja deste computador
// ou da rede privada. Nada é exposto à internet: não há túnel nem redirecionamento de porta.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const RAIZ = path.resolve(import.meta.dirname, '..');
const arg = (n, padrao) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : padrao; };
const modo = arg('--modo', 'previa');
const porta = Number(arg('--porta', 4173));
const base = path.join(RAIZ, 'saida', modo);
const prefixo = arg('--base', '/');
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
};

export const ipPrivado = (ip) => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip.replace(/^::ffff:/, ''));
const local = (ip) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip);

function enderecoDaRede() {
  const candidatos = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal && ipPrivado(i.address));
  return arg('--host', candidatos[0]?.address);
}

function atender(req, res) {
  const cliente = req.socket.remoteAddress ?? '';
  if (!local(cliente) && !ipPrivado(cliente)) { res.writeHead(403).end(); return; }
  let url;
  try { url = new URL(req.url, 'http://x'); } catch { res.writeHead(400).end(); return; }
  let rel;
  try { rel = decodeURIComponent(url.pathname); } catch { res.writeHead(400).end(); return; }
  if (!rel.startsWith(prefixo)) {
    if (`${rel}/` === prefixo) { res.writeHead(301, { Location: prefixo }).end(); return; }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('404');
    return;
  }
  rel = `/${rel.slice(prefixo.length)}`;
  if (rel.endsWith('/')) rel += 'index.html';
  const alvo = path.join(base, path.normalize(rel));
  if (!alvo.startsWith(base + path.sep) || !fs.existsSync(alvo) || !fs.statSync(alvo).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('404');
    return;
  }
  res.writeHead(200, {
    'Content-Type': TIPOS[path.extname(alvo)] ?? 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
  });
  fs.createReadStream(alvo).pipe(res);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  if (!fs.existsSync(base)) { console.error(`Nada em saida/${modo}. Rode: npm.cmd run ${modo}`); process.exit(1); }
  const enderecos = ['127.0.0.1'];
  const rede = process.argv.includes('--so-computador') ? null : enderecoDaRede();
  if (rede) enderecos.push(rede);
  for (const host of enderecos) http.createServer(atender).listen(porta, host);
  console.log(`\n  Computador:  http://localhost:${porta}${prefixo}`);
  console.log(rede ? `  Celular:     http://${rede}:${porta}${prefixo}   (no mesmo Wi-Fi de casa)` : '  Celular:     sem rede privada encontrada (o computador está no Wi-Fi?)');
  console.log('\n  Ctrl+C para parar.\n');
}
