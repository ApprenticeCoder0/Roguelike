import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig, type Plugin } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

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
        if (rel === 'assets/aistudio' || rel.startsWith('assets/aistudio/')) {
          return;
        }
        const stat = fs.statSync(src);
        if (stat.isDirectory()) {
          const entries = fs.readdirSync(src);
          if (entries.length === 0) return;
          for (const entry of entries) {
            copyRecursive(path.join(src, entry), path.join(dest, entry));
          }
          // Skip creating empty public/assets if nothing else remains inside it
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
      : './';

  return {
    base,
    publicDir: false as const,
    plugins: [react(), tailwindcss(), copyCleanPublicAssetsPlugin()],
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
