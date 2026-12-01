/**
 * CoffeeFlow POS — TiDB Cloud Serverless API & SSE Realtime Server
 *
 * Menghubungkan frontend browser CoffeeFlow POS ke TiDB Cloud Serverless
 * melalui koneksi MySQL TLS (Port 4000) secara aman + Server-Sent Events (SSE)
 * untuk sinkronisasi real-time antar HP Customer, Tablet Kasir, Bar KDS, & Kitchen KDS.
 *
 * Cara Menjalankan:
 *   1. Isi kredensial TiDB Cloud di file .env (di root proyek atau di folder tidb-server/)
 *   2. cd tidb-server && npm install
 *   3. npm start
 */

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

// Minimal built-in .env loader (tanpa perlu dependency dotenv)
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  content.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) return;
    const key = trimmed.slice(0, eqIndex).trim();
    let val = trimmed.slice(eqIndex + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && process.env[key] === undefined) {
      process.env[key] = val;
    }
  });
}

loadEnvFile(path.resolve(__dirname, '.env'));
loadEnvFile(path.resolve(__dirname, '..', '.env'));

let mysql;
try {
  mysql = require('mysql2/promise');
} catch (err) {
  console.error('[TiDB Server] Package "mysql2" belum terpasang.');
  console.error('Jalankan perintah berikut terlebih dahulu:');
  console.error('  cd tidb-server && npm install');
  process.exit(1);
}

const SERVER_PORT = Number(process.env.TIDB_SERVER_PORT || 4100);
const API_KEY = (process.env.TIDB_API_KEY || '').trim();

const TIDB_CONFIG = {
  host: (process.env.TIDB_HOST || '').trim(),
  port: Number(process.env.TIDB_PORT || 4000),
  user: (process.env.TIDB_USER || '').trim(),
  password: process.env.TIDB_PASSWORD || '',
  database: (process.env.TIDB_DATABASE || 'coffeeflow_pos').trim()
};

const SAFE_DB_NAME = TIDB_CONFIG.database.replace(/[^a-zA-Z0-9_]/g, '') || 'coffeeflow_pos';
const SNAPSHOT_TABLE = `\`${SAFE_DB_NAME}\`.pos_realtime_snapshots`;

let pool = null;
let tableReady = false;

// Active SSE subscribers grouped by outletSlug
const sseClients = new Map();

function getPool() {
  if (pool) return pool;
  if (!TIDB_CONFIG.host || !TIDB_CONFIG.user) {
    throw new Error('TIDB_HOST dan TIDB_USER belum diisi di file .env');
  }

  pool = mysql.createPool({
    host: TIDB_CONFIG.host,
    port: TIDB_CONFIG.port,
    user: TIDB_CONFIG.user,
    password: TIDB_CONFIG.password,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    ssl: {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: process.env.TIDB_SSL_REJECT_UNAUTHORIZED !== 'false'
    }
  });

  return pool;
}

async function ensureSnapshotTable() {
  if (tableReady) return;
  const db = getPool();
  const safeDb = TIDB_CONFIG.database.replace(/[^a-zA-Z0-9_]/g, '') || 'coffeeflow_pos';

  // Otomatis buat database & seluruh 13 tabel dari file migrasi jika belum ada!
  await db.query(`CREATE DATABASE IF NOT EXISTS \`${safeDb}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);

  const migrationPath = path.resolve(__dirname, '..', 'tidb', 'migrations', '001_coffeeflow_tidb_schema.sql');
  if (fs.existsSync(migrationPath)) {
    const rawSql = fs
      .readFileSync(migrationPath, 'utf8')
      .replace(/--.*$/gm, '')
      .replace(/coffeeflow_pos/g, safeDb);
    const statements = rawSql
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const stmt of statements) {
      await db.query(stmt);
    }
  } else {
    await db.query(`
      CREATE TABLE IF NOT EXISTS \`${safeDb}\`.pos_realtime_snapshots (
        outlet_slug VARCHAR(100) NOT NULL,
        state_json JSON NOT NULL,
        updated_by VARCHAR(120) DEFAULT 'pos',
        client_id VARCHAR(64) DEFAULT NULL,
        version BIGINT NOT NULL DEFAULT 1,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (outlet_slug)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  tableReady = true;
}

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-API-Key');
}

function sendJson(res, statusCode, data) {
  setCorsHeaders(res);
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function isAuthorized(req, urlObj) {
  if (!API_KEY) return true;
  const headerKey = (req.headers['x-api-key'] || '').toString().trim();
  const authHeader = (req.headers['authorization'] || '').toString().trim();
  const bearerKey = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const queryKey = (urlObj.searchParams.get('apiKey') || '').trim();
  return headerKey === API_KEY || bearerKey === API_KEY || queryKey === API_KEY;
}

function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 10 * 1024 * 1024) {
        reject(new Error('Payload terlalu besar (maks 10MB)'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(new Error('Body JSON tidak valid'));
      }
    });
    req.on('error', reject);
  });
}

function parseSnapshotRow(row) {
  if (!row) return null;
  let stateObj = row.state_json;
  if (typeof stateObj === 'string') {
    try {
      stateObj = JSON.parse(stateObj);
    } catch (e) {
      stateObj = null;
    }
  }
  return {
    outlet_slug: row.outlet_slug,
    state_json: stateObj,
    updated_by: row.updated_by || 'pos',
    client_id: row.client_id || null,
    version: Number(row.version || 1),
    updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString()
  };
}

function broadcastSse(outletSlug, eventPayload) {
  const clients = sseClients.get(outletSlug);
  if (!clients || clients.size === 0) return;
  const serialized = `event: snapshot\ndata: ${JSON.stringify(eventPayload)}\n\n`;
  for (const clientRes of clients) {
    try {
      clientRes.write(serialized);
    } catch (e) {
      clients.delete(clientRes);
    }
  }
}

const server = http.createServer(async (req, res) => {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;

  if (!isAuthorized(req, urlObj)) {
    sendJson(res, 401, { ok: false, error: 'Unauthorized: API Key tidak cocok.' });
    return;
  }

  // 1. Health check & TiDB Cloud Connectivity Test
  if (req.method === 'GET' && pathname === '/health') {
    const start = Date.now();
    try {
      const db = getPool();
      await db.query('SELECT 1 AS alive');
      await ensureSnapshotTable();
      sendJson(res, 200, {
        ok: true,
        provider: 'TiDB Cloud Serverless',
        host: TIDB_CONFIG.host,
        database: TIDB_CONFIG.database,
        latencyMs: Date.now() - start,
        sseSubscribers: Array.from(sseClients.values()).reduce((a, s) => a + s.size, 0)
      });
    } catch (err) {
      sendJson(res, 500, {
        ok: false,
        error: `Gagal terhubung ke TiDB Cloud: ${err.message}`
      });
    }
    return;
  }

  // 2. SSE Realtime Stream: GET /api/events/:outletSlug
  const eventsMatch = pathname.match(/^\/api\/events\/([^/]+)$/);
  if (req.method === 'GET' && eventsMatch) {
    const outletSlug = decodeURIComponent(eventsMatch[1]);
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*'
    });
    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, outletSlug })}\n\n`);

    if (!sseClients.has(outletSlug)) {
      sseClients.set(outletSlug, new Set());
    }
    sseClients.get(outletSlug).add(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch (e) {
        clearInterval(heartbeat);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      const set = sseClients.get(outletSlug);
      if (set) {
        set.delete(res);
        if (set.size === 0) sseClients.delete(outletSlug);
      }
    });
    return;
  }

  // 3. Snapshot Pull & Push: GET/PUT /api/snapshot/:outletSlug
  const snapshotMatch = pathname.match(/^\/api\/snapshot\/([^/]+)$/);
  if (snapshotMatch) {
    const outletSlug = decodeURIComponent(snapshotMatch[1]);

    if (req.method === 'GET') {
      try {
        await ensureSnapshotTable();
        const db = getPool();
        const [rows] = await db.query(
          `SELECT outlet_slug, state_json, updated_by, client_id, version, updated_at FROM ${SNAPSHOT_TABLE} WHERE outlet_slug = ? LIMIT 1`,
          [outletSlug]
        );
        const snapshot = rows && rows.length > 0 ? parseSnapshotRow(rows[0]) : null;
        sendJson(res, 200, { ok: true, snapshot });
      } catch (err) {
        sendJson(res, 500, { ok: false, error: err.message });
      }
      return;
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      try {
        const body = await parseJsonBody(req);
        if (!body || !body.state_json) {
          sendJson(res, 400, { ok: false, error: 'Field state_json wajib disertakan.' });
          return;
        }

        await ensureSnapshotTable();
        const db = getPool();
        const updatedBy = String(body.updated_by || 'pos').slice(0, 120);
        const clientId = body.client_id ? String(body.client_id).slice(0, 64) : null;
        const jsonString = JSON.stringify(body.state_json);

        await db.query(
          `INSERT INTO ${SNAPSHOT_TABLE} (outlet_slug, state_json, updated_by, client_id, version)
           VALUES (?, ?, ?, ?, 1)
           ON DUPLICATE KEY UPDATE
             state_json = VALUES(state_json),
             updated_by = VALUES(updated_by),
             client_id = VALUES(client_id),
             version = version + 1,
             updated_at = CURRENT_TIMESTAMP`,
          [outletSlug, jsonString, updatedBy, clientId]
        );

        const [rows] = await db.query(
          `SELECT outlet_slug, state_json, updated_by, client_id, version, updated_at FROM ${SNAPSHOT_TABLE} WHERE outlet_slug = ? LIMIT 1`,
          [outletSlug]
        );

        const saved = parseSnapshotRow(rows[0]);
        broadcastSse(outletSlug, saved);
        sendJson(res, 200, { ok: true, snapshot: saved });
      } catch (err) {
        sendJson(res, 500, { ok: false, error: err.message });
      }
      return;
    }
  }

  sendJson(res, 404, { ok: false, error: 'Endpoint tidak ditemukan.' });
});

server.listen(SERVER_PORT, '0.0.0.0', () => {
  console.log('==========================================================');
  console.log('  CoffeeFlow POS — TiDB Cloud Serverless Sync Server');
  console.log(`  API URL    : http://localhost:${SERVER_PORT}`);
  console.log(`  TiDB Host  : ${TIDB_CONFIG.host || '(BELUM DIISI DI .env)'}`);
  console.log(`  Database   : ${TIDB_CONFIG.database}`);
  console.log(`  API Key    : ${API_KEY ? 'AKTIF (Terproteksi)' : 'Opsional (Bebas di LAN)'}`);
  console.log('==========================================================');
});

async function shutdown() {
  console.log('\nMenutup TiDB Cloud Sync Server...');
  server.close();
  if (pool) {
    try {
      await pool.end();
    } catch (e) {}
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
