import { DEFAULT_CONFIG } from '../config/defaults';
import type { GiftConfig } from '../types';

const STORAGE_KEY = 'christmas-wonderland-3d-config-v1';

export function loadSavedConfig(): GiftConfig {
  // Check URL hash first for shared lightweight links
  try {
    if (window.location.hash.startsWith('#gift=')) {
      const encoded = window.location.hash.slice(6);
      const json = decodeURIComponent(escape(atob(decodeURIComponent(encoded))));
      const parsed = JSON.parse(json) as Partial<GiftConfig>;
      return mergeConfig(parsed);
    }
  } catch {
    // Fall back to localStorage
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneDefaults();
    const parsed = JSON.parse(raw) as Partial<GiftConfig>;
    return mergeConfig(parsed);
  } catch {
    return cloneDefaults();
  }
}

export function saveConfig(config: GiftConfig): { ok: boolean; quotaExceeded?: boolean } {
  try {
    const toStore = { ...config };
    // Avoid exceeding localStorage if custom audio is very large (>2MB base64)
    if (toStore.customMusicDataUrl && toStore.customMusicDataUrl.length > 2_000_000) {
      toStore.customMusicDataUrl = null;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
    return { ok: true };
  } catch {
    try {
      // Retry without photos if quota exceeded
      const slim = { ...config, photos: [], customMusicDataUrl: null };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slim));
      return { ok: false, quotaExceeded: true };
    } catch {
      return { ok: false, quotaExceeded: true };
    }
  }
}

export function clearSavedConfig(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export type ShareStartScene = 'cover' | 'walk' | 'kiss' | 'museum' | 'letter';

export interface ShareLinkOptions {
  baseUrl?: string;
  slug?: string;
  mode: 'gift' | 'editor';
  start: ShareStartScene;
  includeCountdown: boolean;
  includeMusic: boolean;
  includeTheme: boolean;
}

export function buildShareableUrl(
  config: GiftConfig,
  options: boolean | ShareLinkOptions = true
): string {
  const opts: ShareLinkOptions =
    typeof options === 'boolean'
      ? {
          mode: options ? 'gift' : 'editor',
          start: 'cover',
          includeCountdown: config.countdownEnabled,
          includeMusic: config.musicEnabled,
          includeTheme: true,
        }
      : options;

  // Share all text, colors, captions, and optional settings in URL hash
  const lite: Partial<GiftConfig> = {
    theirName: config.theirName,
    yourName: config.yourName,
    theirOutfitColor: config.theirOutfitColor,
    yourOutfitColor: config.yourOutfitColor,
    coverTitle: config.coverTitle,
    coverTagline: config.coverTagline,
    coverSubnote: config.coverSubnote,
    coverButtonText: config.coverButtonText,
    countdownEnabled: opts.includeCountdown ? config.countdownEnabled : false,
    countdownDate: config.countdownDate,
    walkLines: config.walkLines,
    frameCaptions: config.frameCaptions,
    letterHeading: config.letterHeading,
    letterBody: config.letterBody,
    letterSignOff: config.letterSignOff,
    hugButtonLabel: config.hugButtonLabel,
    hugSentMessage: config.hugSentMessage,
    kissHeading: config.kissHeading,
    kissMessage: config.kissMessage,
    footerCredit: config.footerCredit,
    polaroidCaption: config.polaroidCaption,
    musicEnabled: opts.includeMusic,
    themePreset: opts.includeTheme ? config.themePreset : 'aurora',
    snowIntensity: opts.includeTheme ? config.snowIntensity : 1.0,
    autoWalk: config.autoWalk,
  };

  const defaultBase = `${window.location.origin}${window.location.pathname}`;
  const rawBase = (opts.baseUrl || defaultBase).trim().replace(/#.*$/, '').replace(/\?.*$/, '');
  const params = new URLSearchParams();
  const cleanSlug = (opts.slug || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (cleanSlug) params.set('for', cleanSlug);
  if (opts.mode === 'gift') params.set('mode', 'gift');
  if (opts.start && opts.start !== 'cover') params.set('start', opts.start);

  const query = params.toString() ? `?${params.toString()}` : '';
  const encoded = encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(lite)))));
  return `${rawBase}${query}#gift=${encoded}`;
}

export interface PublishedGiftResult {
  ok: boolean;
  slug: string;
  path: string;
  url: string;
}

export interface RemoteGiftRecord {
  slug: string;
  mode: 'gift' | 'editor';
  start: ShareStartScene;
  config: Partial<GiftConfig>;
  savedAt: string;
}

/**
 * Publishes the full customized gift (including uploaded photos!) to Netlify Blobs
 * via /api/gifts so recipients can open a clean short link like /g/for-anshi.
 */
export async function publishGiftLink(
  config: GiftConfig,
  options: ShareLinkOptions
): Promise<PublishedGiftResult> {
  const payloadConfig: GiftConfig = {
    ...config,
    countdownEnabled: options.includeCountdown ? config.countdownEnabled : false,
    musicEnabled: options.includeMusic,
    themePreset: options.includeTheme ? config.themePreset : 'aurora',
    snowIntensity: options.includeTheme ? config.snowIntensity : 1.0,
    // Omit oversized custom audio files (>1.2MB) to stay well under the 6MB function payload limit
    customMusicDataUrl:
      config.customMusicDataUrl && config.customMusicDataUrl.length < 1_200_000
        ? config.customMusicDataUrl
        : null,
  };

  const res = await fetch('/api/gifts', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      slug: options.slug,
      mode: options.mode,
      start: options.start,
      config: payloadConfig,
    }),
  });

  if (!res.ok) {
    let msg = `Could not publish gift link (${res.status})`;
    try {
      const err = (await res.json()) as { error?: string };
      if (err.error) msg = err.error;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  return (await res.json()) as PublishedGiftResult;
}

/** Loads a previously published gift by its /g/:slug path */
export async function fetchGiftBySlug(
  slug: string
): Promise<{ config: GiftConfig; mode: 'gift' | 'editor'; start: ShareStartScene } | null> {
  const res = await fetch(`/api/gifts?slug=${encodeURIComponent(slug)}`, {
    cache: 'no-store',
  });
  if (!res.ok) return null;
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) return null;
  const record = (await res.json()) as RemoteGiftRecord;
  return {
    config: mergeConfig(record.config || {}),
    mode: record.mode === 'editor' ? 'editor' : 'gift',
    start: record.start || 'cover',
  };
}

export function getGiftSlugFromPath(): string | null {
  const match = window.location.pathname.match(/^\/g\/([^/]+)\/?$/i);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

export function downloadConfigJson(config: GiftConfig): void {
  const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = (config.theirName || 'gift').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  a.href = url;
  a.download = `christmas-wonderland-${safeName}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseConfigJson(file: File): Promise<GiftConfig> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<GiftConfig>;
        resolve(mergeConfig(parsed));
      } catch {
        reject(new Error('Invalid JSON gift file'));
      }
    };
    reader.readAsText(file);
  });
}

function cloneDefaults(): GiftConfig {
  return {
    ...DEFAULT_CONFIG,
    walkLines: { ...DEFAULT_CONFIG.walkLines },
    frameCaptions: [...DEFAULT_CONFIG.frameCaptions],
    photos: [],
  };
}

function mergeConfig(partial: Partial<GiftConfig>): GiftConfig {
  const base = cloneDefaults();
  return {
    ...base,
    ...partial,
    walkLines: {
      ...base.walkLines,
      ...(partial.walkLines || {}),
    },
    frameCaptions:
      Array.isArray(partial.frameCaptions) && partial.frameCaptions.length > 0
        ? Array.from({ length: 13 }, (_, i) => partial.frameCaptions![i] ?? base.frameCaptions[i])
        : base.frameCaptions,
    photos: Array.isArray(partial.photos) ? partial.photos.slice(0, 13) : [],
  };
}
