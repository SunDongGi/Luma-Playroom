import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

/** dist 디렉터리 하위 정적 파일 경로를 재귀 수집 */
function collectStaticUrls(rootDir: string, currentDir = rootDir): string[] {
  const urls: string[] = [];
  if (!fs.existsSync(currentDir)) return urls;

  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      urls.push(...collectStaticUrls(rootDir, fullPath));
    } else if (
      entry.name !== 'sw.js' &&
      !entry.name.endsWith('.map') &&
      !entry.name.endsWith('.ts') &&
      !entry.name.endsWith('.tsx')
    ) {
      const rel = path.relative(rootDir, fullPath).split(path.sep).join('/');
      urls.push(`/${rel}`);
    }
  }
  return urls;
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // src/assets가 존재할 경우 프로덕션 dist/로 복사 유지
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
      // 프로덕션 빌드 산출물(JS/CSS/아이콘/매니페스트)을 dist/sw.js의 PRECACHE_URLS에 자동 주입
      {
        name: 'inject-sw-precache',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const swPath = path.join(distDir, 'sw.js');
          if (!fs.existsSync(swPath)) return;

          const staticUrls = Array.from(new Set(['/', ...collectStaticUrls(distDir)]));
          const swSource = fs.readFileSync(swPath, 'utf-8');
          const injected = swSource.replace(
            /const PRECACHE_URLS = \[[\s\S]*?\];/,
            `const PRECACHE_URLS = ${JSON.stringify(staticUrls, null, 2)};`
          );
          fs.writeFileSync(swPath, injected, 'utf-8');
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      host: '0.0.0.0',
      port: 4173,
    },
  };
});
