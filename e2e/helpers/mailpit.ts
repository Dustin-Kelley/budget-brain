const DEFAULT_MAILPIT = 'http://127.0.0.1:54330';

function mailpitBase() {
  return (process.env.MAILPIT_URL ?? DEFAULT_MAILPIT).replace(/\/$/, '');
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function waitForMagicLink(
  email: string,
  options?: { timeoutMs?: number; intervalMs?: number },
): Promise<string> {
  const timeoutMs = options?.timeoutMs ?? 30_000;
  const intervalMs = options?.intervalMs ?? 500;
  const deadline = Date.now() + timeoutMs;
  const base = mailpitBase();

  while (Date.now() < deadline) {
    const search = await fetch(
      `${base}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`,
    );
    if (!search.ok) {
      throw new Error(`Mailpit search failed: ${search.status}`);
    }
    const payload = (await search.json()) as {
      messages?: { ID: string }[];
    };
    const messageId = payload.messages?.[0]?.ID;
    if (messageId) {
      const detail = await fetch(`${base}/api/v1/message/${messageId}`);
      if (!detail.ok) {
        throw new Error(`Mailpit message fetch failed: ${detail.status}`);
      }
      const body = (await detail.json()) as { HTML?: string; Text?: string };
      const html = body.HTML ?? body.Text ?? '';
      const match = html.match(/href="([^"]*\/auth\/confirm[^"]*)"/);
      if (match?.[1]) {
        return match[1].replaceAll('&amp;', '&');
      }
    }
    await sleep(intervalMs);
  }

  throw new Error(`No magic link email for ${email} within ${timeoutMs}ms`);
}