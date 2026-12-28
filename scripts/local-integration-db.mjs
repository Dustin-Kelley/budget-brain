import net from 'node:net';

export const LOCAL_INTEGRATION_DB_DEFAULT =
  'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

export const INTEGRATION_TESTS_SKIP_MESSAGE =
  'Skipping integration tests: they need local Postgres (127.0.0.1, localhost, or ::1). ' +
  'Start `supabase start`, or rely on CI — every pull request runs integration tests there.';

function normalizeDbHostname(hostname) {
  if (hostname.startsWith('[') && hostname.endsWith(']')) {
    return hostname.slice(1, -1);
  }
  return hostname;
}

export function isLocalDatabaseUrl(connectionString) {
  try {
    const hostname = normalizeDbHostname(
      new URL(connectionString.replace(/^postgresql:\/\//, 'http://')).hostname,
    );
    return hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '::1';
  } catch {
    return false;
  }
}

export function resolveLocalIntegrationDatabaseUrl() {
  const configured = process.env.DATABASE_URL?.trim();
  const candidate = configured ?? LOCAL_INTEGRATION_DB_DEFAULT;
  if (!isLocalDatabaseUrl(candidate)) return null;
  return candidate;
}

export function probePostgres(url) {
  const parsed = new URL(url.replace(/^postgresql:\/\//, 'http://'));
  const host = normalizeDbHostname(parsed.hostname);
  const port = Number(parsed.port || 5432);
  return new Promise((resolve) => {
    const socket = net.connect({ host, port });
    const finish = (ok) => {
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(2000, () => finish(false));
    socket.on('connect', () => finish(true));
    socket.on('error', () => finish(false));
  });
}

export async function integrationPostgresReachable() {
  const url = resolveLocalIntegrationDatabaseUrl();
  if (!url) return false;
  return probePostgres(url);
}