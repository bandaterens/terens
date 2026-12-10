// Servidor local mínimo, sem dependências.
//   node scripts/servir.mjs --modo previa [--porta 4173]
// Por padrão escuta SÓ em 127.0.0.1 (este computador).
//
// Modo celular (opcional, explícito): node scripts/servir.mjs --modo rascunho --celular [--minutos 30]
//   Para abrir a revisão no celular, na MESMA rede Wi-Fi de casa. Controles:
//   - escuta só no endereço privado da rede local (192.168.x, 10.x, 172.16–31.x), nunca em 0.0.0.0;
//   - recusa qualquer cliente que não seja da rede privada;
//   - exige uma chave aleatória (gerada a cada execução) no primeiro acesso; depois, um cookie
//     HttpOnly/SameSite=Strict. Sem a chave: 403;
//   - desliga sozinho depois de --minutos (padrão 30).
//   Não é hospedagem: o conteúdo pendente continua sem ser publicado. noindex não é controle de acesso;
//   a chave e a rede privada são.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

const RAIZ = path.resolve(import.meta.dirname, '..');
const arg = (n, padrao) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : padrao; };
const modo = arg('--modo', 'previa');
const porta = Number(arg('--porta', 4173));
const celular = process.argv.includes('--celular');
const minutos = Number(arg('--minutos', 30));
const base = path.join(RAIZ, 'saida', modo);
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

if (!fs.existsSync(base)) { console.error(`Nada em saida/${modo}. Rode: npm run ${modo}`); process.exit(1); }

const host = celular ? enderecoDaRede() : '127.0.0.1';
if (!host) { console.error('Nenhum endereço de rede privada encontrado (o computador está no Wi-Fi?).'); process.exit(1); }
const chave = crypto.randomBytes(16).toString('hex');
const COOKIE = 'terens_chave';

const servidor = http.createServer((req, res) => {
  const cliente = req.socket.remoteAddress ?? '';
  let url;
  try { url = new URL(req.url, 'http://x'); } catch { res.writeHead(400).end(); return; }
  if (celular) {
    if (!local(cliente) && !ipPrivado(cliente)) { res.writeHead(403).end(); return; }
    const temCookie = (req.headers.cookie ?? '').split(/;\s*/).includes(`${COOKIE}=${chave}`);
    const temChave = url.searchParams.get('chave') === chave;
    if (!temCookie && !temChave) { res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' }).end('403: abra o endereço completo, com a chave, mostrado no computador.'); return; }
    if (temChave && !temCookie) {
      url.searchParams.delete('chave');
      res.writeHead(303, { Location: url.pathname + url.search, 'Set-Cookie': `${COOKIE}=${chave}; HttpOnly; SameSite=Strict; Path=/`, 'Cache-Control': 'no-store' }).end();
      return;
    }
  }
  let rel;
  try { rel = decodeURIComponent(url.pathname); } catch { res.writeHead(400).end(); return; }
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
});

servidor.listen(porta, host, () => {
  if (!celular) { console.log(`saida/${modo} em http://${host}:${porta}/  (Ctrl+C para parar)`); return; }
  console.log(`saida/${modo} na rede local, só para revisão (desliga em ${minutos} min; Ctrl+C para parar antes).`);
  console.log(`No celular, no mesmo Wi-Fi, abra:\n\n  http://${host}:${porta}/?chave=${chave}\n`);
  console.log('Não compartilhe este endereço. A chave muda a cada execução.');
  setTimeout(() => { console.log('Tempo esgotado: servidor desligado.'); servidor.close(); process.exit(0); }, minutos * 60_000).unref();
});
