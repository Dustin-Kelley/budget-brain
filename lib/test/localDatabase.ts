export const LOCAL_INTEGRATION_DB_DEFAULT =
  'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

export const INTEGRATION_TESTS_SKIP_MESSAGE =
  'Skipping integration tests: they need local Postgres (127.0.0.1, localhost, or ::1). ' +
  'Start `supabase start`, or rely on CI — every pull request runs integration tests there.';

function normalizeDbHostname(hostname: string) {
  if (hostname.startsWith('[') && hostname.endsWith(']')) {
    return hostname.slice(1, -1);
  }
  return hostname;
}

export function isLocalDatabaseUrl(connectionString: string) {
  try {
    const hostname = normalizeDbHostname(
      new URL(connectionString.replace(/^postgresql:\/\//, 'http://')).hostname,
    );
    return hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '::1';
  } catch {
    return false;
  }
}

/** Integration/e2e only — never use to gate app runtime or `npm run dev`. */
export function resolveLocalIntegrationDatabaseUrl(): string | null {
  const configured = process.env.DATABASE_URL?.trim();
  const candidate = configured ?? LOCAL_INTEGRATION_DB_DEFAULT;
  if (!isLocalDatabaseUrl(candidate)) return null;
  return candidate;
}

export function requireLocalIntegrationDatabaseUrl(): string {
  const url = resolveLocalIntegrationDatabaseUrl();
  if (!url) {
    throw new Error(INTEGRATION_TESTS_SKIP_MESSAGE);
  }
  return url;
}

/** When a single integration file is run directly without local Postgres. */
export function exitUnlessLocalIntegrationDb() {
  if (resolveLocalIntegrationDatabaseUrl()) return;
  console.log(`\n${INTEGRATION_TESTS_SKIP_MESSAGE}\n`);
  process.exit(0);
}