import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function run(cmd, options = {}) {
  return execSync(cmd, {
    cwd: rootDir,
    stdio: 'inherit',
    ...options
  });
}

function getWitaTimestamp() {
  return new Date().toLocaleString('sv-SE', {
    timeZone: 'Asia/Makassar',
    hour12: false
  }) + ' WITA';
}

try {
  console.log('1/4 Build produksi terbaru...');
  run('npm run build');

  console.log('2/4 Menyiapkan file untuk commit (mengamankan .env)...');
  run('git add -A');
  try {
    execSync('git reset -- .env .env.local', { cwd: rootDir, stdio: 'ignore' });
  } catch (e) {}

  const status = execSync('git status --porcelain', { cwd: rootDir, encoding: 'utf8' }).trim();
  if (!status) {
    console.log('Tidak ada perubahan baru untuk di-commit. Mencoba sinkronisasi push...');
    run('git push origin main');
    console.log('Selesai! Repository GitHub sudah paling baru.');
    process.exit(0);
  }

  const customMsg = process.argv.slice(2).join(' ').trim();
  const commitMsg = customMsg || `Auto update Suka Latte POS (${getWitaTimestamp()})`;

  console.log(`3/4 Membuat commit otomatis: "${commitMsg}"`);
  run(`git commit -m ${JSON.stringify(commitMsg)}`);

  console.log('4/4 Mengirim (push) ke GitHub origin/main...');
  run('git push origin main');

  console.log('\n============================================================');
  console.log('  SUKSES! Perubahan sudah otomatis di-commit & push ke GitHub.');
  console.log('  GitHub Actions akan otomatis memperbarui GitHub Pages.');
  console.log('============================================================\n');
} catch (err) {
  console.error('\nGagal melakukan auto commit & push:', err.message);
  process.exit(1);
}
