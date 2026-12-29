import fs from 'node:fs';
import path from 'node:path';

const patchFile = process.argv[2] || 'patch.json';
const root = process.cwd();
const ops = JSON.parse(fs.readFileSync(path.resolve(root, patchFile), 'utf8'));

for (const op of ops) {
  const target = path.resolve(root, op.file);
  let content = fs.readFileSync(target, 'utf8');
  if (!content.includes(op.find)) {
    throw new Error(`Bulunamadı (${op.file}): ${op.find.slice(0, 80)}`);
  }
  content = content.replace(op.find, op.replace);
  fs.writeFileSync(target, content, 'utf8');
  console.log('Güncellendi:', op.file);
}