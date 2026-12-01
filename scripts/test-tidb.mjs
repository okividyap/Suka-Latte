import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function loadEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  fs.readFileSync(filePath, 'utf8')
    .split(/\r?\n/)
    .forEach((line) => {
      const t = line.trim();
      if (!t || t.startsWith('#')) return;
      const idx = t.indexOf('=');
      if (idx === -1) return;
      const k = t.slice(0, idx).trim();
      let v = t.slice(idx + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      if (k && process.env[k] === undefined) process.env[k] = v;
    });
}

loadEnv(path.join(rootDir, '.env'));

async function main() {
  const start = Date.now();
  const safeDb = (process.env.TIDB_DATABASE || 'coffeeflow_pos').replace(/[^a-zA-Z0-9_]/g, '') || 'coffeeflow_pos';
  const conn = await mysql.createConnection({
    host: process.env.TIDB_HOST,
    port: Number(process.env.TIDB_PORT || 4000),
    user: process.env.TIDB_USER,
    password: process.env.TIDB_PASSWORD,
    ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true }
  });

  try {
    const [ping] = await conn.query('SELECT 1 AS alive, VERSION() AS version');
    const migrationPath = path.join(rootDir, 'tidb', 'migrations', '001_coffeeflow_tidb_schema.sql');
    const rawSql = fs.readFileSync(migrationPath, 'utf8').replace(/coffeeflow_pos/g, safeDb);
    const statements = rawSql
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean);

    for (const stmt of statements) {
      await conn.query(stmt);
    }

    const [tables] = await conn.query(`SHOW TABLES FROM \`${safeDb}\``);
    console.log(`OK | TiDB ${ping[0].version} | Latency ${Date.now() - start}ms | DB: ${safeDb} | Tables: ${tables.length}`);
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('FAILED:', err.message);
  process.exit(1);
});
