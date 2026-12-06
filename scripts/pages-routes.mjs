import { copyFileSync, mkdirSync } from 'node:fs';

for (const route of ['status', 'monthly', '2027']) {
  mkdirSync(`dist/${route}`, { recursive: true });
  copyFileSync('dist/index.html', `dist/${route}/index.html`);
}
