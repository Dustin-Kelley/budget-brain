#!/usr/bin/env node
// Discover all lib test files for tsx/node:test (globs are not expanded by tsx on Linux).
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

function collectTests(dir, includeIntegration) {
  /** @type {string[]} */
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTests(path, includeIntegration));
      continue;
    }
    if (!entry.name.endsWith('.test.ts')) continue;
    if (!includeIntegration && entry.name.endsWith('.integration.test.ts')) continue;
    files.push(path);
  }
  return files;
}

const includeIntegration = !process.argv.includes('--unit');
const files = collectTests(join(process.cwd(), 'lib'), includeIntegration).sort();

if (files.length === 0) {
  console.error('No test files found under lib/');
  process.exit(1);
}

const result = spawnSync('npx', ['tsx', '--test', ...files], {
  stdio: 'inherit',
  env: process.env,
});

process.exit(result.status ?? 1);