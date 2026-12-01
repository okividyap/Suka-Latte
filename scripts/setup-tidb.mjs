import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function jsString(val) {
  return JSON.stringify(String(val ?? ''));
}

async function main() {
  const rl = readline.createInterface({ input, output });
  try {
    console.log('\n============================================================');
    console.log('  ☕ CoffeeFlow POS — Wizard Pengaturan TiDB Cloud (VS Code)');
    console.log('============================================================\n');
    console.log('Pilih mode koneksi TiDB Cloud:');
    console.log('  1. API_SERVER   (Direkomendasikan — pakai tidb-server/server.js + Realtime SSE)');
    console.log('  2. DATA_SERVICE (Langsung ke URL HTTPS Endpoint TiDB Cloud Data Service)\n');

    const modeChoice = (await rl.question('Pilih mode [1/2] (default 1): ')).trim();
    const mode = modeChoice === '2' ? 'DATA_SERVICE' : 'API_SERVER';

    let apiUrl = 'http://localhost:4100';
    let tidbHost = 'gateway01.ap-southeast-1.prod.aws.tidbcloud.com';
    let tidbPort = '4000';
    let tidbUser = '';
    let tidbPassword = '';
    let tidbDatabase = 'coffeeflow_pos';

    if (mode === 'DATA_SERVICE') {
      apiUrl = (await rl.question('Masukkan URL Endpoint TiDB Cloud Data Service: ')).trim();
    } else {
      const customUrl = (await rl.question('URL TiDB Sync Server (Enter untuk http://localhost:4100): ')).trim();
      if (customUrl) apiUrl = customUrl;
      tidbHost = (await rl.question('TiDB Cloud Host (contoh gateway01...tidbcloud.com): ')).trim() || tidbHost;
      tidbPort = (await rl.question('TiDB Cloud Port (Enter untuk 4000): ')).trim() || '4000';
      tidbUser = (await rl.question('TiDB Cloud Username: ')).trim();
      tidbPassword = (await rl.question('TiDB Cloud Password: ')).trim();
      tidbDatabase = (await rl.question('Nama Database (Enter untuk coffeeflow_pos): ')).trim() || 'coffeeflow_pos';
    }

    const apiKey = (await rl.question('API Key / Token Keamanan (opsional, Enter jika kosong): ')).trim();
    const outletSlug = (await rl.question('Outlet Slug (Enter untuk coffeeflow-dps): ')).trim() || 'coffeeflow-dps';
    const enableAns = (await rl.question('Aktifkan sinkronisasi TiDB Cloud sekarang? [Y/n] (default Y): ')).trim().toLowerCase();
    const enabled = enableAns !== 'n' && enableAns !== 'no';

    // 1. Update tidb-config.js (langsung terbaca browser / Live Server tanpa perlu rebuild!)
    const tidbConfigContent = `// ============================================================================
// CoffeeFlow POS — Pengaturan Cepat TiDB Cloud (Edit langsung di VS Code!)
// ============================================================================
// Dihasilkan otomatis oleh "npm run setup:tidb" — boleh diedit manual kapan saja.
// ============================================================================

window.COFFEEFLOW_TIDB_CONFIG = {
  enabled: ${enabled},
  mode: ${jsString(mode)},
  apiUrl: ${jsString(apiUrl)},
  apiKey: ${jsString(apiKey)},
  outletSlug: ${jsString(outletSlug)}
};
`;
    fs.writeFileSync(path.join(rootDir, 'tidb-config.js'), tidbConfigContent, 'utf8');

    // 2. Update .env (dibaca oleh tidb-server/server.js)
    const envContent = `# CoffeeFlow POS — Kredensial TiDB Cloud Serverless
TIDB_HOST=${tidbHost}
TIDB_PORT=${tidbPort}
TIDB_USER=${tidbUser}
TIDB_PASSWORD=${tidbPassword}
TIDB_DATABASE=${tidbDatabase}
TIDB_SERVER_PORT=4100
TIDB_API_KEY=${apiKey}

VITE_TIDB_MODE=${mode}
VITE_TIDB_API_URL=${apiUrl}
VITE_TIDB_API_KEY=${apiKey}
VITE_OUTLET_SLUG=${outletSlug}
VITE_PRINT_GATEWAY_URL=http://localhost:4000
`;
    fs.writeFileSync(path.join(rootDir, '.env'), envContent, 'utf8');

    console.log('\n✅ Konfigurasi TiDB Cloud berhasil disimpan ke:');
    console.log('   1. tidb-config.js (langsung aktif di browser & Live Server!)');
    console.log('   2. .env           (kredensial aman untuk tidb-server/server.js)\n');
    if (mode === 'API_SERVER') {
      console.log('Langkah berikutnya:');
      console.log('  cd tidb-server && npm install && npm start');
      console.log('Lalu refresh browser CoffeeFlow POS Anda!\n');
    } else {
      console.log('Silakan refresh browser CoffeeFlow POS Anda dan klik "Tes Koneksi TiDB" di menu Toko & Cloud!\n');
    }
  } finally {
    rl.close();
  }
}

main();
