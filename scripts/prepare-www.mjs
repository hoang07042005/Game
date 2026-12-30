import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const outDir = path.join(root, 'www');
const files = ['index.html', 'room.html', 'profile.html', 'layout.html', 'game-health.html'];
const dirs = ['games', 'js', 'images'];

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.join(outDir, 'styles'), { recursive: true });

for (const file of files) {
  fs.copyFileSync(path.join(root, file), path.join(outDir, file));
}
for (const dir of dirs) {
  fs.cpSync(path.join(root, dir), path.join(outDir, dir), { recursive: true });
}
fs.copyFileSync(path.join(root, 'styles', 'tailwind.css'), path.join(outDir, 'styles', 'tailwind.css'));
