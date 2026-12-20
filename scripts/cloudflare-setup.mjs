#!/usr/bin/env node
/**
 * One-shot Cloudflare provisioning for MathPal:
 *   1. checks that Wrangler is logged in
 *   2. creates the `mathpal-db` D1 database if it does not exist yet
 *      and writes its database_id into wrangler.toml
 *   3. applies the D1 migrations (schema + curriculum seed) remotely
 *
 * Usage: npm run cf:setup   (after `npx wrangler login` or with
 *        CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID set)
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const wranglerTomlPath = resolve(root, 'wrangler.toml');
const DB_NAME = 'mathpal-db';

function runWrangler(args, { capture = false } = {}) {
  const localBin = resolve(root, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
  const command = existsSync(localBin) ? process.execPath : 'npx';
  const finalArgs = existsSync(localBin) ? [localBin, ...args] : ['wrangler', ...args];
  const result = spawnSync(command, finalArgs, {
    cwd: root,
    encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    shell: !existsSync(localBin) && process.platform === 'win32',
  });
  return result;
}

function fail(message) {
  console.error(`\n✖ ${message}`);
  process.exit(1);
}

console.log('☁️  MathPal → Cloudflare setup\n');

const whoami = runWrangler(['whoami'], { capture: true });
if (whoami.status !== 0) {
  const detail = `${whoami.stdout ?? ''}\n${whoami.stderr ?? ''}`;
  if (/not logged in|auth token|CLOUDFLARE_API_TOKEN/i.test(detail)) {
    fail(
      'Wrangler is not logged in.\n' +
        '  Run:    npx wrangler login\n' +
        '  Or set: CLOUDFLARE_API_TOKEN (and CLOUDFLARE_ACCOUNT_ID if your token can access multiple accounts)\n' +
        '  Then re-run: npm run cf:setup',
    );
  }
  console.error(detail.trim());
  fail('Could not verify your Cloudflare login with Wrangler.');
}
console.log('✓ Wrangler is authenticated');

function listDatabases() {
  const result = runWrangler(['d1', 'list', '--json'], { capture: true });
  if (result.status !== 0) return [];
  try {
    const parsed = JSON.parse(result.stdout.slice(result.stdout.indexOf('[')));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

let databases = listDatabases();
let database = databases.find((db) => db.name === DB_NAME);

if (!database) {
  console.log(`• Creating D1 database "${DB_NAME}"…`);
  const created = runWrangler(['d1', 'create', DB_NAME], { capture: true });
  if (created.status !== 0) {
    console.error(`${created.stdout ?? ''}\n${created.stderr ?? ''}`);
    fail(`Could not create the D1 database "${DB_NAME}".`);
  }
  databases = listDatabases();
  database = databases.find((db) => db.name === DB_NAME);
}

if (!database?.uuid) fail(`Created/found "${DB_NAME}" but could not read its database_id. Create it manually with: npx wrangler d1 create ${DB_NAME}`);

let toml = readFileSync(wranglerTomlPath, 'utf8');
const idPattern = /database_id\s*=\s*"([^"]*)"/;
const currentId = toml.match(idPattern)?.[1] ?? '';
if (currentId !== database.uuid) {
  toml = toml.replace(idPattern, `database_id = "${database.uuid}"`);
  writeFileSync(wranglerTomlPath, toml);
  console.log(`✓ Wrote database_id ${database.uuid} into wrangler.toml`);
} else {
  console.log(`✓ wrangler.toml already points at ${DB_NAME} (${database.uuid})`);
}

// Always apply migrations -- Wrangler's migration ledger makes this safe to
// re-run, and it is how existing deployments pick up new SQL files.
console.log('• Applying D1 migrations to the remote database…');
const applied = runWrangler(['d1', 'migrations', 'apply', DB_NAME, '--remote']);
if (applied.status !== 0) fail('D1 migrations failed. Fix the error above and re-run: npm run cf:setup');
console.log('✓ Migrations applied (schema + curriculum seed)');

console.log(`
Next steps:
  1. (Optional) Enable AI-written reports:
       npx wrangler secret put GROQ_API_KEY
     Without it, MathPal still works and uses the built-in rule-based reports.
  2. (Optional) Protect the manual cron endpoint:
       npx wrangler secret put CRON_SECRET
     (Weekly reports already run automatically via the Cron Trigger in wrangler.toml.)
  3. Build and deploy:
       npm run deploy
`);
