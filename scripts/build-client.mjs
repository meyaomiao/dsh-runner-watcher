#!/usr/bin/env node
/**
 * Build the DSH web sidebar client bundle (`src/client.ts` -> `lib/client.js`).
 *
 * Wraps the CJS output in `window.__ModuleLoader__.load({ id, factory })`
 * using `package.json`'s `name` so DSH's client loader resolves it cleanly.
 */

import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';

const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));

const banner = [
  `window.__ModuleLoader__.load({ id: ${JSON.stringify(pkg.name)}, factory: (require) => {`,
  'var module = { exports: {} };',
  'var exports = module.exports;',
].join('\n');
const footer = '\nreturn module.exports;\n}});';

await build({
  entryPoints: ['src/client.ts'],
  outfile: 'lib/client.js',
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: ['es2022'],
  jsx: 'automatic',
  external: ['react', 'react-dom/*', '@deepseek-ai/*'],
  banner: { js: banner },
  footer: { js: footer },
});

console.log(`${pkg.name}: built lib/client.js`);
