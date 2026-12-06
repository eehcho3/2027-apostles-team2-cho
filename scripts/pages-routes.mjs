import { copyFileSync, mkdirSync } from 'node:fs';

for (const route of ['status', 'monthly']) {
  mkdirSync(`dist/${route}`, { recursive: true });
  copyFileSync('dist/index.html', `dist/${route}/index.html`);
}
