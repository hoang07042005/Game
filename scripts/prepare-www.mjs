import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const outDir = path.join(root, 'www');
const files = ['index.html'];
const dirs = ['pages', 'games', 'js', 'images'];

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.join(outDir, 'styles'), { recursive: true });

for (const file of files) {
  fs.copyFileSync(path.join(root, file), path.join(outDir, file));
}
for (const dir of dirs) {
  fs.cpSync(path.join(root, dir), path.join(outDir, dir), { recursive: true });
}
for (const cssFile of fs.readdirSync(path.join(root, 'styles'))) {
  if (cssFile.endsWith('.css') && cssFile !== 'input.css') {
    fs.copyFileSync(path.join(root, 'styles', cssFile), path.join(outDir, 'styles', cssFile));
  }
}
