#!/usr/bin/env node
// Discover all lib test files for tsx/node:test (globs are not expanded by tsx on Linux).
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import {
  INTEGRATION_TESTS_FAIL_MESSAGE,
  INTEGRATION_TESTS_SKIP_MESSAGE,
  integrationDbRequired,
  integrationPostgresReachable,
  resolveLocalIntegrationDatabaseUrl,
} from './local-integration-db.mjs';

const require = createRequire(import.meta.url);
const tsxCli = join(dirname(require.resolve('tsx/package.json')), 'dist', 'cli.mjs');

function collectTests(dir) {
  /** @type {string[]} */
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTests(path));
      continue;
    }
    if (!entry.name.endsWith('.test.ts')) continue;
    files.push(path);
  }
  return files;
}

function partition(files) {
  const unit = [];
  const integration = [];
  for (const file of files) {
    if (file.endsWith('.integration.test.ts')) integration.push(file);
    else unit.push(file);
  }
  return { unit, integration };
}

function runTsxTests(files) {
  if (files.length === 0) return 0;
  const result = spawnSync(process.execPath, [tsxCli, '--test', ...files], {
    stdio: 'inherit',
    env: process.env,
    windowsHide: true,
  });
  return result.status ?? 1;
}

const unitOnly = process.argv.includes('--unit');
const all = collectTests(join(process.cwd(), 'lib')).sort();
const { unit, integration } = partition(all);

if (unitOnly) {
  process.exit(runTsxTests(unit));
}

let status = runTsxTests(unit);
if (status !== 0) process.exit(status);

if (integration.length === 0) process.exit(0);

const reachable = await integrationPostgresReachable();
if (!reachable) {
  const detail = resolveLocalIntegrationDatabaseUrl()
    ? 'Postgres is not accepting connections.'
    : 'DATABASE_URL is missing or not a local host (127.0.0.1, localhost, ::1).';
  if (integrationDbRequired()) {
    console.error(`\n${INTEGRATION_TESTS_FAIL_MESSAGE}\n${detail}\n`);
    process.exit(1);
  }
  console.log(`\n${INTEGRATION_TESTS_SKIP_MESSAGE}\n`);
  process.exit(0);
}

console.log(`\nRunning ${integration.length} integration test file(s) against local Postgres.\n`);
status = runTsxTests(integration);
process.exit(status);