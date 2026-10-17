import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Runtime `env.prod` plugin:
 * 1. Serves the live root `env.prod` at `/env.prod` with `Cache-Control: no-store`
 *    in both `vite dev` and `vite preview` (so changing `env.prod` AFTER `npm run build`
 *    immediately takes effect without rebuilding).
 * 2. Copies `env.prod` into `dist/env.prod` during build so container/static
 *    servers can also serve or volume-mount `/env.prod` at runtime.
 */
function runtimeEnvProdPlugin() {
  const serveEnvProd = (req, res, next) => {
    const cleanUrl = (req.url || '').split('?')[0];
    if (cleanUrl === '/env.prod') {
      const envProdPath = path.resolve(process.cwd(), 'env.prod');
      if (fs.existsSync(envProdPath)) {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        res.end(fs.readFileSync(envProdPath, 'utf-8'));
        return;
      }
    }
    next();
  };

  return {
    name: 'caselogger-runtime-env-prod',
    configureServer(server) {
      server.middlewares.use(serveEnvProd);
    },
    configurePreviewServer(server) {
      server.middlewares.use(serveEnvProd);
    },
    closeBundle() {
      const src = path.resolve(process.cwd(), 'env.prod');
      const destDir = path.resolve(process.cwd(), 'dist');
      if (fs.existsSync(src) && fs.existsSync(destDir)) {
        fs.copyFileSync(src, path.join(destDir, 'env.prod'));
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), runtimeEnvProdPlugin()],
  server: { port: 5173 },
  build: { chunkSizeWarningLimit: 1500 },
});
