import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.resolve(rootDir, 'dist');
const PORT = Number(process.env.PORT || 5500);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('Folder dist/ belum ada. Jalankan "npm run build" terlebih dahulu.');
  process.exit(1);
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  // Serve root tidb-config.js langsung agar perubahan URL/API Key di VS Code langsung terbaca
  if (urlPath === '/tidb-config.js' || urlPath === '/dist/tidb-config.js') {
    const cfgPath = path.join(rootDir, 'tidb-config.js');
    if (fs.existsSync(cfgPath)) {
      res.writeHead(200, {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Cache-Control': 'no-cache'
      });
      fs.createReadStream(cfgPath).pipe(res);
      return;
    }
  }

  let relativePath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  if (relativePath.startsWith('dist/')) {
    relativePath = relativePath.slice(5);
  }
  const filePath = path.resolve(distDir, relativePath);

  if (!filePath.startsWith(distDir)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    const finalPath = !err && stats.isFile() ? filePath : path.join(distDir, 'index.html');
    const ext = path.extname(finalPath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    fs.createReadStream(finalPath).pipe(res);
  });
});

function openBrowser(url) {
  const cmd =
    process.platform === 'darwin'
      ? `open "${url}"`
      : process.platform === 'win32'
      ? `start "" "${url}"`
      : `xdg-open "${url}"`;
  exec(cmd);
}

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    const url = `http://127.0.0.1:${PORT}/`;
    console.log(`Server sudah aktif di ${url}. Membuka browser...`);
    openBrowser(url);
    process.exit(0);
  }
  console.error('Gagal menjalankan server:', err.message);
  process.exit(1);
});

function getLanIp() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return '127.0.0.1';
}

server.listen(PORT, '0.0.0.0', () => {
  const lanIp = getLanIp();
  const url = `http://${lanIp}:${PORT}/`;
  console.log('====================================================');
  console.log('  Suka Latte POS — Local & Wi-Fi HP Server Aktif');
  console.log(`  Buka di HP & Laptop : ${url}`);
  console.log('  Tekan Ctrl+C untuk menghentikan server');
  console.log('====================================================');
  openBrowser(url);
});
