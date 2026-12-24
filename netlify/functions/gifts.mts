import { getStore } from '@netlify/blobs';
import type { Config, Context } from '@netlify/functions';

const STORE_NAME = 'christmas-gifts';

function sanitizeSlug(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return cleaned || `gift-${Date.now().toString(36)}`;
}

export default async (req: Request, context: Context) => {
  const store = getStore({ name: STORE_NAME, consistency: 'strong' });

  // GET /api/gifts/:slug — fetch a saved gift for the recipient
  if (req.method === 'GET') {
    const slug = sanitizeSlug(context.params?.slug || '');
    if (!slug) {
      return Response.json({ error: 'Missing gift slug' }, { status: 400 });
    }
    const data = await store.get(slug, { type: 'json' });
    if (data === null) {
      return Response.json({ error: 'Gift not found' }, { status: 404 });
    }
    return Response.json(data, {
      status: 200,
      headers: { 'cache-control': 'no-store' },
    });
  }

  // POST /api/gifts — save a customized gift and return its clean /g/:slug link
  if (req.method === 'POST') {
    try {
      const bodyText = await req.text();
      if (bodyText.length > 5_500_000) {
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

      await store.setJSON(slug, record);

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

  return Response.json({ error: 'Method not allowed' }, { status: 405 });
};

export const config: Config = {
  path: ['/api/gifts', '/api/gifts/:slug'],
  method: ['GET', 'POST'],
};
