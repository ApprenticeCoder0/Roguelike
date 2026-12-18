import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const STATIC_MIME_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.ogg': 'audio/ogg',
  '.oga': 'audio/ogg',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

function isAllowedAiStudioAsset(relPath: string): boolean {
  const ext = path.posix.extname(relPath).toLowerCase();
  return relPath.startsWith('assets/aistudio/') && (ext === '.ogg' || ext === '.oga');
}

function devPublicAssetsMiddlewarePlugin(): Plugin {
  return {
    name: 'dev-public-assets-middleware',
    configureServer(server) {
      const pubDir = path.resolve(__dirname, 'public');
      server.middlewares.use((req, res, next) => {
        if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) {
          return next();
        }
        const rawPath = req.url.split('?')[0];
        let decoded = '';
        try {
          decoded = decodeURIComponent(rawPath);
        } catch {
          return next();
        }
        if (decoded === '/') {
          return next();
        }
        const safeRel = path.posix.normalize(decoded).replace(/^\/+/, '');
        if (!safeRel || safeRel.startsWith('..')) {
          return next();
        }
        if (
          (safeRel === 'assets/aistudio' || safeRel.startsWith('assets/aistudio/')) &&
          !isAllowedAiStudioAsset(safeRel)
        ) {
          return next();
        }
        const candidate = path.resolve(pubDir, safeRel);
        if (!candidate.startsWith(pubDir + path.sep) || !fs.existsSync(candidate)) {
          if (isAllowedAiStudioAsset(safeRel)) {
            res.statusCode = 404;
            res.end();
            return;
          }
          return next();
        }
        const stat = fs.statSync(candidate);
        if (!stat.isFile()) {
          return next();
        }
        const ext = path.extname(candidate).toLowerCase();
        const mime = STATIC_MIME_TYPES[ext];
        if (!mime) {
          return next();
        }

        const totalSize = stat.size;
        const rangeHeader = req.headers.range;
        res.setHeader('Content-Type', mime);
        res.setHeader('Accept-Ranges', 'bytes');
        res.setHeader('Cache-Control', 'public, max-age=3600');

        if (typeof rangeHeader === 'string' && rangeHeader.startsWith('bytes=')) {
          const [startRaw, endRaw] = rangeHeader.replace(/^bytes=/, '').split('-');
          const start = startRaw ? Number.parseInt(startRaw, 10) : 0;
          const end = endRaw ? Number.parseInt(endRaw, 10) : totalSize - 1;
          if (
            Number.isFinite(start) &&
            Number.isFinite(end) &&
            start >= 0 &&
            end >= start &&
            end < totalSize
          ) {
            const chunkSize = end - start + 1;
            res.statusCode = 206;
            res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
            res.setHeader('Content-Length', String(chunkSize));
            if (req.method === 'HEAD') {
              res.end();
              return;
            }
            fs.createReadStream(candidate, { start, end }).pipe(res);
            return;
          }
          res.statusCode = 416;
          res.setHeader('Content-Range', `bytes */${totalSize}`);
          res.end();
          return;
        }

        res.statusCode = 200;
        res.setHeader('Content-Length', String(totalSize));
        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        fs.createReadStream(candidate).pipe(res);
      });
    },
  };
}

function copyCleanPublicAssetsPlugin(): Plugin {
  let outDir = path.resolve(__dirname, 'dist');
  return {
    name: 'copy-clean-public-assets',
    configResolved(config) {
      outDir = path.resolve(__dirname, config.build.outDir);
    },
    closeBundle() {
      const pubDir = path.resolve(__dirname, 'public');
      if (!fs.existsSync(pubDir)) return;

      const copyRecursive = (src: string, dest: string) => {
        const rel = path.relative(pubDir, src).replace(/\\/g, '/');
        const stat = fs.statSync(src);
        if (stat.isDirectory()) {
          if (rel.startsWith('assets/aistudio/')) {
            return;
          }
          const entries = fs.readdirSync(src);
          if (entries.length === 0) return;
          for (const entry of entries) {
            copyRecursive(path.join(src, entry), path.join(dest, entry));
          }
          return;
        }
        if (rel.startsWith('assets/aistudio/') && !isAllowedAiStudioAsset(rel)) {
          return;
        }
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(src, dest);
      };

      copyRecursive(pubDir, outDir);
    },
  };
}

export default defineConfig(() => {
  const rawBase = process.env.VITE_BASE_PATH;
  const base =
    rawBase !== undefined
      ? rawBase === ''
        ? '/'
        : rawBase.endsWith('/')
          ? rawBase
          : `${rawBase}/`
      : '/';

  return {
    base,
    publicDir: false as const,
    plugins: [
      react(),
      tailwindcss(),
      devPublicAssetsMiddlewarePlugin(),
      copyCleanPublicAssetsPlugin(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: '/',
          name: 'Magic Survival: Abyss of Magics',
          short_name: 'AbyssMagics',
          description:
            'Dark Fantasy 16-Bit Pixel Art survival roguelike with deep spell progression, magic fusions, boss gauntlets, and fluid touch & gamepad controls.',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          orientation: 'any',
          background_color: '#0a0807',
          theme_color: '#0d0a08',
          categories: ['games', 'entertainment'],
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
            {
              src: '/icon.svg',
              sizes: 'any',
              type: 'image/svg+xml',
            },
          ],
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          navigateFallbackDenylist: [/^\/api\//, /^\/ws\//, /^\/\.netlify\//],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'google-fonts-stylesheets',
                expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 30 },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-webfonts',
                cacheableResponse: { statuses: [0, 200] },
                expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      chunkSizeWarningLimit: 600,
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return undefined;
            if (
              id.includes('/node_modules/react/') ||
              id.includes('/node_modules/react-dom/') ||
              id.includes('/node_modules/scheduler/')
            ) {
              return 'vendor-react';
            }
            if (id.includes('/node_modules/firebase/') || id.includes('/node_modules/@firebase/')) {
              return 'vendor-firebase';
            }
            if (id.includes('/node_modules/lucide-react/')) {
              return 'vendor-icons';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
