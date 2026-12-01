/**
 * CoffeeFlow POS — Local Print Gateway (No. 14)
 * Bridge HTTP -> Raw TCP Socket Port 9100 untuk Printer Thermal LAN / Wi-Fi (80mm ESC/POS)
 * Jalankan di komputer kasir / Mini PC: `node server.js`
 */
const http = require('http');
const net = require('net');

const PORT = process.env.PRINT_GATEWAY_PORT || 4000;
const processedIdempotencyKeys = new Set();

// Bangun buffer ESC/POS 80mm + Auto Cut kertas
function buildEscPosBuffer(text) {
  const bytes = [];
  bytes.push(0x1B, 0x40); // ESC @ Initialize
  bytes.push(0x1B, 0x33, 30); // Line spacing

  const lines = String(text || '').split('\n');
  for (const line of lines) {
    const isHeader =
      line.includes('***') ||
      line.includes('REKAP') ||
      line.includes('MEJA:') ||
      line.includes('GRAND TOTAL');

    bytes.push(0x1B, 0x45, isHeader ? 0x01 : 0x00); // Bold ON/OFF
    for (let i = 0; i < line.length; i++) {
      const code = line.charCodeAt(i);
      bytes.push(code < 128 ? code : 63); // ASCII safe
    }
    bytes.push(0x0A); // LF
  }

  bytes.push(0x0A, 0x0A, 0x0A); // Feed 3 lines
  bytes.push(0x1D, 0x56, 0x42, 0x00); // GS V 66 0 Partial Cut
  return Buffer.from(bytes);
}

// Kirim buffer ESC/POS langsung ke Printer Thermal LAN / Wi-Fi via Raw TCP Port 9100
function sendRawTcpToPrinter(ip, port, buffer, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    let settled = false;

    socket.setTimeout(timeoutMs);

    socket.connect(Number(port) || 9100, ip, () => {
      socket.write(buffer, () => {
        socket.end();
      });
    });

    socket.on('close', () => {
      if (!settled) {
        settled = true;
        resolve({ ok: true, ip, port: Number(port) || 9100, bytesSent: buffer.length });
      }
    });

    socket.on('timeout', () => {
      if (!settled) {
        settled = true;
        socket.destroy();
        reject(new Error(`Timeout koneksi ke printer ${ip}:${port} (${timeoutMs}ms). Pastikan printer menyala & 1 jaringan.`));
      }
    });

    socket.on('error', (err) => {
      if (!settled) {
        settled = true;
        reject(new Error(`Gagal terhubung ke printer ${ip}:${port} — ${err.message}`));
      }
    });
  });
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(payload));
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }

  // Health check endpoint
  if (req.method === 'GET' && req.url === '/health') {
    sendJson(res, 200, {
      status: 'ONLINE',
      service: 'CoffeeFlow Local Print Gateway',
      port: PORT,
      processedJobs: processedIdempotencyKeys.size,
      timestamp: new Date().toISOString()
    });
    return;
  }

  // Print & Test endpoints
  if (req.method === 'POST' && (req.url === '/api/print' || req.url === '/api/test-printer')) {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });

    req.on('end', async () => {
      try {
        const data = JSON.parse(body || '{}');
        const ip = data.ip;
        const port = Number(data.port) || 9100;

        if (!ip) {
          sendJson(res, 400, { ok: false, error: 'IP address printer wajib diisi.' });
          return;
        }

        // Anti cetak ganda (Idempotency check — PRD Section 8.4)
        if (req.url === '/api/print' && data.idempotencyKey) {
          if (processedIdempotencyKeys.has(data.idempotencyKey)) {
            sendJson(res, 200, {
              ok: true,
              skippedDuplicate: true,
              message: `Job ${data.idempotencyKey} sudah pernah dicetak (dicegah cetak ganda).`
            });
            return;
          }
        }

        const textToPrint =
          req.url === '/api/test-printer'
            ? [
                '================================',
                '   *** TEST PRINTER BERHASIL ***',
                '        COFFEEFLOW POS v1.0',
                '--------------------------------',
                `STASIUN: ${data.station || 'TEST'}`,
                `IP:      ${ip}:${port}`,
                `WAKTU:   ${new Date().toLocaleString('id-ID')}`,
                '--------------------------------',
                'Koneksi LAN / Wi-Fi ESC/POS OK!',
                '================================'
              ].join('\n')
            : data.content || '';

        const buffer = buildEscPosBuffer(textToPrint);
        const result = await sendRawTcpToPrinter(ip, port, buffer);

        if (req.url === '/api/print' && data.idempotencyKey) {
          processedIdempotencyKeys.add(data.idempotencyKey);
          if (processedIdempotencyKeys.size > 500) {
            const first = processedIdempotencyKeys.values().next().value;
            processedIdempotencyKeys.delete(first);
          }
        }

        console.log(`[PRINTED] ${data.station || 'PRINTER'} -> ${ip}:${port} (${result.bytesSent} bytes)`);
        sendJson(res, 200, { ok: true, ...result });
      } catch (err) {
        console.error('[PRINT ERROR]', err.message);
        sendJson(res, 502, { ok: false, error: err.message });
      }
    });
    return;
  }

  sendJson(res, 404, { ok: false, error: 'Endpoint tidak ditemukan' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`==================================================`);
  console.log(`  CoffeeFlow Local Print Gateway AKTIF!`);
  console.log(`  URL: http://localhost:${PORT}`);
  console.log(`  Siap mengirim ESC/POS ke Printer LAN/Wi-Fi :9100`);
  console.log(`==================================================`);
});
