import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const base = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const tailwind = join(dirname(require.resolve('@tailwindcss/cli/package.json')), 'dist/index.mjs');
execFileSync(process.execPath, [tailwind, '-i', 'src/editor-controls.css', '-o', 'dist/glass-ui.css', '--minify'], { cwd: base, stdio: 'inherit' });

await build({
  absWorkingDir: base,
  entryPoints: ['src/glass-ui.tsx'],
  outfile: 'dist/glass-ui.js',
  bundle: true,
  platform: 'browser',
  target: ['es2022', 'safari16.4'],
  format: 'esm',
  jsx: 'automatic',
  minify: true,
  legalComments: 'linked',
  define: { 'process.env.NODE_ENV': '"production"' },
  alias: { '@': resolve(base, 'src') },
  charset: 'utf8',
});

const notices = ['Liquid Glass UI v3.4 beta\nhttps://github.com/bilalgursen/liquid-glass\n' +
  await readFile(join(base, 'src/components/liquid-glass/LICENSE'), 'utf8')];

for (const project of ['react', 'react-dom', 'scheduler', '@ui-sdk/core', '@ui-sdk/react', 'tailwindcss']) {
  // Package exports can forbid resolving package.json; follow the dependency from the project instead.
  const directory = join(base, 'node_modules', project);
  const manifest = JSON.parse(await readFile(join(directory, 'package.json'), 'utf8'));
  let license;
  for (const filename of ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'license', 'license.md']) {
    try { license = await readFile(join(directory, filename), 'utf8'); break; }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  if (!license) throw new Error(`Missing license text for ${project}`);
  notices.push(`${project} ${manifest.version}\n\n${license}`);
}
await writeFile(join(base, 'dist/THIRD_PARTY_NOTICES.txt'), notices.join('\n\n---\n\n'));
