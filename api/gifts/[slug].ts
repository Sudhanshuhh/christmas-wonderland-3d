import { list } from '@vercel/blob';

function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const parts = url.pathname.split('/').filter(Boolean);
  const rawSlug = parts[parts.length - 1] || '';
  const slug = sanitizeSlug(decodeURIComponent(rawSlug));
  if (!slug || slug === 'gifts') {
    return Response.json({ error: 'Missing gift slug' }, { status: 400 });
  }

  try {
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
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Failed to load gift' },
      { status: 500 }
    );
  }
}
