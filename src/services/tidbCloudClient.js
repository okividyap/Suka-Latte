// CoffeeFlow POS — TiDB Cloud Serverless Realtime Sync Client (No. 13)
// Mendukung 2 mode:
// 1. API_SERVER  : Koneksi ke tidb-server/server.js (MySQL TLS Port 4000 + SSE Realtime)
// 2. DATA_SERVICE: Koneksi langsung ke TiDB Cloud Data Service HTTPS Endpoint

const STORAGE_TIDB_CONFIG = 'coffeeflow_tidb_config';
const STORAGE_TIDB_FILE_SIG = 'coffeeflow_tidb_file_sig';
const LEGACY_SUPABASE_KEY = 'coffeeflow_supabase_config';

function normalizeBaseUrl(rawUrl) {
  return String(rawUrl || '').trim().replace(/\/+$/, '');
}

function isValidHttpUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch (e) {
    return false;
  }
}

function isPublicHttpsPage() {
  if (typeof window === 'undefined') return false;
  return (
    window.location.protocol === 'https:' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
  );
}

function isLocalhostUrl(url) {
  try {
    const host = new URL(url).hostname;
    return host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0';
  } catch (e) {
    return false;
  }
}

class TiDBCloudService {
  constructor() {
    this.clientId = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    this.eventSource = null;
    this.pollTimer = null;
    this.lastVersion = 0;
    this.lastUpdatedAt = null;
    this.config = this.loadConfig();
  }

  loadConfig() {
    const publicHttps = isPublicHttpsPage();

    const sanitizeConfig = (raw) => {
      const apiUrl = normalizeBaseUrl(raw.apiUrl || '');
      // Di GitHub Pages (HTTPS publik), browser iPhone/Android memblokir http://localhost (Mixed Content).
      // Jadi sinkronisasi otomatis hanya aktif jika apiUrl sudah memakai HTTPS publik (atau di komputer lokal).
      const blockedMixedContent = publicHttps && (isLocalhostUrl(apiUrl) || apiUrl.startsWith('http://'));
      return {
        mode: raw.mode === 'DATA_SERVICE' ? 'DATA_SERVICE' : 'API_SERVER',
        apiUrl,
        apiKey: String(raw.apiKey || '').trim(),
        outletSlug: String(raw.outletSlug || 'suka-latte').trim() || 'suka-latte',
        enabled: !!(raw.enabled && isValidHttpUrl(apiUrl) && !blockedMixedContent)
      };
    };

    try {
      // Hapus sisa konfigurasi lama jika sebelumnya pernah menyimpan Supabase
      if (localStorage.getItem(LEGACY_SUPABASE_KEY)) {
        localStorage.removeItem(LEGACY_SUPABASE_KEY);
      }

      // 1. Cek file tidb-config.js (edit langsung di VS Code -> langsung aktif saat refresh / GitHub Pages!)
      const fileCfg = typeof window !== 'undefined' ? window.COFFEEFLOW_TIDB_CONFIG : null;
      if (fileCfg && typeof fileCfg === 'object') {
        const normalizedFile = sanitizeConfig(fileCfg);
        const currentSig = JSON.stringify(normalizedFile);
        const lastSig = localStorage.getItem(STORAGE_TIDB_FILE_SIG);

        if (currentSig !== lastSig) {
          localStorage.setItem(STORAGE_TIDB_FILE_SIG, currentSig);
          if (normalizedFile.enabled || !localStorage.getItem(STORAGE_TIDB_CONFIG)) {
            localStorage.setItem(STORAGE_TIDB_CONFIG, JSON.stringify(normalizedFile));
            return normalizedFile;
          }
        }
      }

      // 2. Cek konfigurasi tersimpan dari menu Super Admin (Toko & Cloud)
      const saved = localStorage.getItem(STORAGE_TIDB_CONFIG);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return sanitizeConfig(parsed);
        }
      }
    } catch (e) {}

    // 3. Fallback ke variabel .env (VITE_TIDB_*)
    const envUrl = normalizeBaseUrl(import.meta.env.VITE_TIDB_API_URL || '');
    return sanitizeConfig({
      mode: import.meta.env.VITE_TIDB_MODE === 'DATA_SERVICE' ? 'DATA_SERVICE' : 'API_SERVER',
      apiUrl: envUrl || 'https://sukalatte.com',
      apiKey: String(import.meta.env.VITE_TIDB_API_KEY || '').trim(),
      outletSlug: String(import.meta.env.VITE_OUTLET_SLUG || 'suka-latte').trim() || 'suka-latte',
      enabled: !!(envUrl && isValidHttpUrl(envUrl))
    });
  }

  saveConfig(newConfig) {
    this.disconnectRealtime();
    const apiUrl = normalizeBaseUrl(newConfig.apiUrl || '');
    this.config = {
      mode: newConfig.mode === 'DATA_SERVICE' ? 'DATA_SERVICE' : 'API_SERVER',
      apiUrl,
      apiKey: String(newConfig.apiKey || '').trim(),
      outletSlug: String(newConfig.outletSlug || 'suka-latte').trim() || 'suka-latte',
      enabled: !!(newConfig.enabled && isValidHttpUrl(apiUrl))
    };
    this.lastVersion = 0;
    this.lastUpdatedAt = null;

    try {
      localStorage.setItem(STORAGE_TIDB_CONFIG, JSON.stringify(this.config));
      localStorage.removeItem(LEGACY_SUPABASE_KEY);
    } catch (e) {}

    return this.config;
  }

  isConfigured() {
    return !!(this.config.enabled && isValidHttpUrl(this.config.apiUrl));
  }

  buildHeaders(extra = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...extra
    };
    if (this.config.apiKey) {
      headers['X-API-Key'] = this.config.apiKey;
      headers['Authorization'] = `Bearer ${this.config.apiKey}`;
    }
    return headers;
  }

  async fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, {
        ...options,
        signal: controller.signal
      });
    } finally {
      clearTimeout(timer);
    }
  }

  getSnapshotEndpoint() {
    const base = normalizeBaseUrl(this.config.apiUrl);
    const slug = encodeURIComponent(this.config.outletSlug);
    if (this.config.mode === 'DATA_SERVICE') {
      return `${base}?outlet_slug=${slug}`;
    }
    return `${base}/api/snapshot/${slug}`;
  }

  async testConnection() {
    if (!isValidHttpUrl(this.config.apiUrl)) {
      return {
        ok: false,
        message: 'URL TiDB Cloud API tidak valid. Gunakan awalan http:// atau https:// (contoh: https://sukalatte.com atau http://sukalatte.id).'
      };
    }

    try {
      if (this.config.mode === 'DATA_SERVICE') {
        const res = await this.fetchWithTimeout(this.getSnapshotEndpoint(), {
          method: 'GET',
          headers: this.buildHeaders()
        });
        if (!res.ok) {
          return {
            ok: false,
            message: `TiDB Cloud Data Service merespons HTTP ${res.status}. Periksa URL endpoint & API Key Anda.`
          };
        }
        return {
          ok: true,
          message: `Terhubung ke TiDB Cloud Data Service (${this.config.outletSlug})!`
        };
      }

      const healthUrl = `${normalizeBaseUrl(this.config.apiUrl)}/health`;
      const res = await this.fetchWithTimeout(healthUrl, {
        method: 'GET',
        headers: this.buildHeaders()
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        return {
          ok: false,
          message: data.error || `Server TiDB Cloud merespons error HTTP ${res.status}. Periksa kredensial .env TiDB Cloud.`
        };
      }

      return {
        ok: true,
        message: `Terhubung ke TiDB Cloud (${data.database || 'coffeeflow_pos'} • ${data.latencyMs || 0}ms)!`
      };
    } catch (err) {
      const isTimeout = err?.name === 'AbortError';
      return {
        ok: false,
        message: isTimeout
          ? `Timeout menghubungi ${this.config.apiUrl}. Pastikan tidb-server/server.js sedang berjalan.`
          : `Tidak dapat menjangkau ${this.config.apiUrl}. Jalankan: cd tidb-server && npm install && npm start`
      };
    }
  }

  extractSnapshotObject(data) {
    if (!data) return null;
    // Format dari tidb-server/server.js
    if (data.snapshot && data.snapshot.state_json) {
      return data.snapshot;
    }
    // Format dari TiDB Cloud Data Service (rows array)
    if (data.data && Array.isArray(data.data.rows) && data.data.rows.length > 0) {
      const row = data.data.rows[0];
      let stateObj = row.state_json;
      if (typeof stateObj === 'string') {
        try {
          stateObj = JSON.parse(stateObj);
        } catch (e) {
          stateObj = null;
        }
      }
      if (!stateObj) return null;
      return {
        state_json: stateObj,
        version: Number(row.version || 0),
        updated_at: row.updated_at || null,
        client_id: row.client_id || null
      };
    }
    return null;
  }

  async pushSnapshot(statePayload, updatedBy = 'pos') {
    if (!this.isConfigured()) return false;
    try {
      const method = this.config.mode === 'DATA_SERVICE' ? 'POST' : 'PUT';
      const res = await this.fetchWithTimeout(this.getSnapshotEndpoint(), {
        method,
        headers: this.buildHeaders(),
        body: JSON.stringify({
          outlet_slug: this.config.outletSlug,
          state_json: statePayload,
          updated_by: updatedBy,
          client_id: this.clientId
        })
      });

      if (!res.ok) {
        console.warn('[TiDB Cloud] Push gagal:', res.status);
        return false;
      }

      const data = await res.json().catch(() => null);
      const snap = this.extractSnapshotObject(data);
      if (snap) {
        if (snap.version) this.lastVersion = snap.version;
        if (snap.updated_at) this.lastUpdatedAt = snap.updated_at;
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  async pullSnapshot(force = false) {
    if (!this.isConfigured()) return null;
    try {
      const res = await this.fetchWithTimeout(this.getSnapshotEndpoint(), {
        method: 'GET',
        headers: this.buildHeaders()
      });
      if (!res.ok) return null;

      const data = await res.json().catch(() => null);
      const snap = this.extractSnapshotObject(data);
      if (!snap || !snap.state_json) return null;

      if (!force) {
        if (snap.client_id && snap.client_id === this.clientId) return null;
        if (snap.version && snap.version <= this.lastVersion) return null;
        if (!snap.version && snap.updated_at && snap.updated_at === this.lastUpdatedAt) return null;
      }

      if (snap.version) this.lastVersion = snap.version;
      if (snap.updated_at) this.lastUpdatedAt = snap.updated_at;
      return snap.state_json;
    } catch (e) {
      return null;
    }
  }

  disconnectRealtime() {
    if (this.eventSource) {
      try {
        this.eventSource.close();
      } catch (e) {}
      this.eventSource = null;
    }
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  subscribeRealtime(onRemoteSnapshot) {
    this.disconnectRealtime();
    if (!this.isConfigured()) return () => {};

    const startFallbackPolling = (intervalMs = 3000) => {
      if (this.pollTimer) return;
      this.pollTimer = setInterval(async () => {
        const remote = await this.pullSnapshot(false);
        if (remote) onRemoteSnapshot(remote);
      }, intervalMs);
    };

    // Mode API_SERVER: gunakan Server-Sent Events (SSE) real-time + fallback polling jika putus
    if (this.config.mode === 'API_SERVER' && typeof EventSource !== 'undefined') {
      try {
        const slug = encodeURIComponent(this.config.outletSlug);
        const keyQuery = this.config.apiKey ? `?apiKey=${encodeURIComponent(this.config.apiKey)}` : '';
        const sseUrl = `${normalizeBaseUrl(this.config.apiUrl)}/api/events/${slug}${keyQuery}`;

        const es = new EventSource(sseUrl);
        this.eventSource = es;

        es.addEventListener('snapshot', (event) => {
          try {
            const snap = JSON.parse(event.data);
            if (!snap || !snap.state_json) return;
            if (snap.client_id && snap.client_id === this.clientId) return;
            if (snap.version && snap.version <= this.lastVersion) return;

            if (snap.version) this.lastVersion = snap.version;
            if (snap.updated_at) this.lastUpdatedAt = snap.updated_at;
            onRemoteSnapshot(snap.state_json);
          } catch (e) {}
        });

        es.onerror = () => {
          startFallbackPolling(3000);
        };
      } catch (e) {
        startFallbackPolling(3000);
      }
    } else {
      startFallbackPolling(3500);
    }

    return () => {
      this.disconnectRealtime();
    };
  }
}

export const tidbCloud = new TiDBCloudService();
