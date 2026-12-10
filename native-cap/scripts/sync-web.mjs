// 루트 프로덕션 웹 빌드(../dist)를 native-cap/www로 복사해 앱 내부 번들에 포함(서버 URL 미사용)
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const capDir = path.resolve(import.meta.dirname, '..');
const rootDir = path.resolve(capDir, '..');
const distDir = path.join(rootDir, 'dist');
const wwwDir = path.join(capDir, 'www');

// 루트 웹 앱이 아직 빌드되지 않았거나 최신화 필요 시 프로덕션 빌드 수행
execSync('npm run build', { cwd: rootDir, stdio: 'inherit' });

fs.rmSync(wwwDir, { recursive: true, force: true });
fs.cpSync(distDir, wwwDir, { recursive: true });
console.log(`[sync-web] ../dist -> ${wwwDir} 복사 완료 (오프라인 번들 포함)`);
