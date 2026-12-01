// ============================================================================
// Suka Latte POS — Pengaturan URL HP (Apple & Android) + TiDB Cloud
// ============================================================================
// 1. URL Publik GitHub Pages (4G/5G/Wi-Fi): https://okividyap.github.io/Suka-Latte
// 2. URL Wi-Fi Kedai (Langsung Scan HP)   : http://192.168.18.61:3001
// 3. Server Sinkronisasi TiDB Cloud       : http://192.168.18.61:4100
// ============================================================================

window.COFFEEFLOW_TIDB_CONFIG = {
  enabled: true,
  mode: 'API_SERVER',
  publicBaseUrl: 'https://okividyap.github.io/Suka-Latte',
  altBaseUrl: 'http://192.168.18.61:3001',
  apiUrl: 'http://192.168.18.61:4100',
  apiKey: 'coffeeflow123',
  outletSlug: 'suka-latte'
};
