import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ignored = new Set(['.git', 'node_modules', '.next', 'dist', 'coverage']);
const files = [];

function collect(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!ignored.has(entry.name)) collect(path.join(directory, entry.name));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.js')) {
      files.push(path.join(directory, entry.name));
    }
  }
}

collect('.');
files.sort();

if (files.length === 0) {
  console.error('لم يتم العثور على ملفات JavaScript لفحصها.');
  process.exit(1);
}

const failures = [];
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    failures.push({ file, output: (result.stderr || result.stdout || 'فشل فحص الصياغة').trim() });
  }
}

console.log(`تم فحص الصياغة النحوية لـ ${files.length} ملف JavaScript.`);
if (failures.length) {
  for (const failure of failures) {
    console.error(['', `✖ ${failure.file}`, failure.output].join('\n'));
  }
  process.exit(1);
}
console.log('نجحت جميع فحوص JavaScript.');
