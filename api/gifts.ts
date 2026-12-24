import { put, list } from '@vercel/blob';

function sanitizeSlug(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return cleaned || `gift-${Date.now().toString(36)}`;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const slug = sanitizeSlug(url.searchParams.get('slug') || '');
  if (!slug) {
    return Response.json({ error: 'Missing gift slug' }, { status: 400 });
  }
  const { blobs } = await list({ prefix: `gifts/${slug}.json`, limit: 1 });
  const match = blobs.find((b) => b.pathname === `gifts/${slug}.json`);
  if (!match) {
    return Response.json({ error: 'Gift not found' }, { status: 404 });
  }
  const res = await fetch(match.url, { cache: 'no-store' });
  if (!res.ok) {
    return Response.json({ error: 'Gift not found' }, { status: 404 });
  }
  const data = await res.json();
  return Response.json(data, {
    status: 200,
    headers: { 'cache-control': 'no-store' },
  });
}

export async function POST(req: Request) {
  try {
    const bodyText = await req.text();
    if (bodyText.length > 4_300_000) {
      return Response.json(
        { error: 'Gift payload is too large. Try removing a couple photos or large custom audio.' },
        { status: 413 }
      );
    }
    const parsed = JSON.parse(bodyText) as {
      slug?: string;
      config?: Record<string, unknown>;
      mode?: 'gift' | 'editor';
      start?: string;
    };
    if (!parsed || !parsed.config || typeof parsed.config !== 'object') {
      return Response.json({ error: 'Invalid gift config' }, { status: 400 });
    }

    const slug = sanitizeSlug(parsed.slug || String(parsed.config.theirName || 'gift'));
    const record = {
      slug,
      mode: parsed.mode === 'editor' ? 'editor' : 'gift',
      start: parsed.start || 'cover',
      config: parsed.config,
      savedAt: new Date().toISOString(),
    };

    await put(`gifts/${slug}.json`, JSON.stringify(record), {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
    });

    const origin = new URL(req.url).origin;
    const params = new URLSearchParams();
    if (record.mode === 'editor') params.set('mode', 'editor');
    if (record.start && record.start !== 'cover') params.set('start', record.start);
    const query = params.toString() ? `?${params.toString()}` : '';
    return Response.json({
      ok: true,
      slug,
      path: `/g/${slug}${query}`,
      url: `${origin}/g/${slug}${query}`,
    });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Failed to save gift' },
      { status: 500 }
    );
  }
}
