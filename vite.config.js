import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

const stripLiveServerFallbackAndCopyConfig = () => ({
  name: 'strip-live-server-fallback-and-copy-config',
  apply: 'build',
  transformIndexHtml(html) {
    return html.replace(
      /<!-- LIVE_SERVER_FALLBACK_START -->[\s\S]*?<!-- LIVE_SERVER_FALLBACK_END -->/g,
      ''
    );
  },
  closeBundle() {
    const srcCfg = path.resolve(process.cwd(), 'tidb-config.js');
    const distCfg = path.resolve(process.cwd(), 'dist', 'tidb-config.js');
    if (fs.existsSync(srcCfg)) {
      fs.copyFileSync(srcCfg, distCfg);
    }
  }
});

export default defineConfig({
  base: './',
  plugins: [react(), stripLiveServerFallbackAndCopyConfig()],
  server: {
    port: 3000,
    host: true
  }
});
