import { cp, mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
execFileSync(process.execPath, ['scripts/build-glass.mjs'], { cwd: fileURLToPath(root), stdio: 'inherit' });
const docs = new URL('docs/', root);
await mkdir(docs, { recursive: true });
await cp(new URL('dist/', root), docs, { recursive: true });
await writeFile(new URL('.nojekyll', docs), '');
