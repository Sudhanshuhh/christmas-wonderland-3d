import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Link2,
  Loader2,
  RotateCcw,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type { GiftConfig } from '../types';
import {
  buildShareableUrl,
  downloadConfigJson,
  parseConfigJson,
  publishGiftLink,
  type ShareStartScene,
} from '../utils/share';

interface ShareModalProps {
  config: GiftConfig;
  onImport: (next: GiftConfig) => void;
  onReset: () => void;
  onOpenGiftMode: () => void;
  onClose: () => void;
}

const START_OPTIONS: Array<{ id: ShareStartScene; label: string }> = [
  { id: 'cover', label: 'Cover' },
  { id: 'walk', label: 'The Walk' },
  { id: 'kiss', label: 'Kissing Spot' },
  { id: 'museum', label: 'Museum' },
  { id: 'letter', label: 'Letter' },
];

export function ShareModal({
  config,
  onImport,
  onReset,
  onOpenGiftMode,
  onClose,
}: ShareModalProps) {
  const defaultSlug = `for-${(config.theirName || 'you')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')}`;

  const [slug, setSlug] = useState(defaultSlug);
  const [mode, setMode] = useState<'gift' | 'editor'>('gift');
  const [start, setStart] = useState<ShareStartScene>('cover');
  const [includeCountdown, setIncludeCountdown] = useState(config.countdownEnabled);
  const [includeMusic, setIncludeMusic] = useState(config.musicEnabled);
  const [includeTheme, setIncludeTheme] = useState(true);

  const [publishing, setPublishing] = useState(false);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  const [publishNote, setPublishNote] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const fallbackUrl = useMemo(
    () =>
      buildShareableUrl(config, {
        slug,
        mode,
        start,
        includeCountdown,
        includeMusic,
        includeTheme,
      }),
    [config, slug, mode, start, includeCountdown, includeMusic, includeTheme]
  );

  const finalUrl = publishedUrl || fallbackUrl;

  const handlePublish = async () => {
    setPublishing(true);
    setPublishNote(null);
    try {
      const res = await publishGiftLink(config, {
        slug,
        mode,
        start,
        includeCountdown,
        includeMusic,
        includeTheme,
      });
      setPublishedUrl(res.url);
      setPublishNote('Live gift link created with all your photos & custom message!');
      try {
        await navigator.clipboard.writeText(res.url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } catch {
        // ignore clipboard block
      }
    } catch {
      // Local dev fallback when Netlify Functions aren't attached yet
      setPublishedUrl(null);
      setPublishNote(
        'Short /g/ links with photos activate once the Blob store is connected on Vercel. Instant preview link copied below!'
      );
      try {
        await navigator.clipboard.writeText(fallbackUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } catch {
        // ignore
      }
    } finally {
      setPublishing(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(finalUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleImport = async (file: File | null) => {
    if (!file) return;
    try {
      setImportError(null);
      const parsed = await parseConfigJson(file);
      onImport(parsed);
      onClose();
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to import file');
    }
  };

  const cleanSlugPreview = (slug || 'for-you')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <div className="animate-pop-in relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#ece1d4] bg-[#fffdf9] p-6 shadow-2xl studio-scroll">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close share modal"
          title="Close"
          className="absolute right-4 top-4 rounded-full bg-[#f3ece2] p-1.5 text-[#7a685b] hover:bg-[#e7ddd0] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <h3 className="font-festive text-2xl text-[#2e241f]">
          Create Her Gift Link
        </h3>
        <p className="mt-1 text-[12.5px] text-[#7c6a5d]">
          Customize her link name and opening moment — when she taps it, she lands
          straight inside the live gifted website!
        </p>

        <div className="mt-4 space-y-3.5">
          {/* Custom Link Settings */}
          <div className="space-y-3 rounded-2xl border border-[#e7ddd0] bg-[#faf6f0] p-4">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#6e5c50]">
                  Custom link name
                </label>
                <div className="flex items-center overflow-hidden rounded-xl border border-[#dfd3c3] bg-white focus-within:border-[#b54c86]">
                  <span className="bg-[#f3ece2] px-2 py-1.5 text-[11px] font-bold text-[#7c6a5d]">
                    /g/
                  </span>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => {
                      setSlug(e.target.value);
                      setPublishedUrl(null);
                    }}
                    placeholder="for-anshi"
                    className="min-w-0 flex-1 px-2.5 py-1.5 text-[12px] font-semibold text-[#2e241f] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#6e5c50]">
                  When she opens it
                </label>
                <div className="grid grid-cols-2 rounded-xl border border-[#dfd3c3] bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('gift');
                      setPublishedUrl(null);
                    }}
                    className={`rounded-lg py-1 text-[11px] font-extrabold transition cursor-pointer ${
                      mode === 'gift' ? 'bg-[#2e241f] text-white' : 'text-[#6e5c50]'
                    }`}
                  >
                    Gift View
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('editor');
                      setPublishedUrl(null);
                    }}
                    className={`rounded-lg py-1 text-[11px] font-extrabold transition cursor-pointer ${
                      mode === 'editor' ? 'bg-[#2e241f] text-white' : 'text-[#6e5c50]'
                    }`}
                  >
                    Editable
                  </button>
                </div>
              </div>
            </div>

            {/* Start scene picker */}
            <div>
              <label className="mb-1 block text-[11px] font-bold text-[#6e5c50]">
                Start directly at
              </label>
              <div className="flex flex-wrap gap-1.5">
                {START_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setStart(opt.id);
                      setPublishedUrl(null);
                    }}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                      start === opt.id
                        ? 'bg-[#b54c86] text-white shadow-sm'
                        : 'border border-[#dfd3c3] bg-white text-[#5e4d42] hover:bg-[#f6efe5]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Include toggles */}
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11.5px] font-bold text-[#5e4d42]">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeCountdown}
                  onChange={(e) => {
                    setIncludeCountdown(e.target.checked);
                    setPublishedUrl(null);
                  }}
                  className="accent-[#b54c86]"
                />
                Countdown
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeMusic}
                  onChange={(e) => {
                    setIncludeMusic(e.target.checked);
                    setPublishedUrl(null);
                  }}
                  className="accent-[#b54c86]"
                />
                Music
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeTheme}
                  onChange={(e) => {
                    setIncludeTheme(e.target.checked);
                    setPublishedUrl(null);
                  }}
                  className="accent-[#b54c86]"
                />
                Theme &amp; Snow
              </label>
            </div>

            {/* Hero Create & Copy Live Gift Link button */}
            <button
              type="button"
              onClick={handlePublish}
              disabled={publishing}
              className="btn-gold-shimmer flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-[14px] font-extrabold text-[#3c2405] transition hover:scale-[1.01] active:scale-[0.99] disabled:opacity-70 cursor-pointer"
            >
              {publishing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving gift link…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  {publishedUrl ? 'Update & Copy Live Link' : `Create & Copy /g/${cleanSlugPreview}`}
                </>
              )}
            </button>

            {publishNote && (
              <p className="text-center text-[11.5px] font-bold text-[#3f7a53]">
                {publishNote}
              </p>
            )}

            {/* Ready Link Box */}
            <div className="flex gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-xl border border-[#dfd3c3] bg-white px-3 py-2">
                <Link2 className="h-3.5 w-3.5 shrink-0 text-[#9c8c7c]" />
                <input
                  type="text"
                  readOnly
                  value={finalUrl}
                  className="min-w-0 flex-1 bg-transparent text-[11px] font-semibold text-[#5e4d42] outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#2e241f] px-3.5 py-2 text-[12px] font-bold text-white hover:bg-[#44362f] cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <a
                href={finalUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center justify-center rounded-xl border border-[#dfd3c3] bg-white px-2.5 text-[#2e241f] hover:bg-[#f3ece2]"
                title="Open gift link in new tab"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Quick Fullscreen Preview */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenGiftMode();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#e0d4c6] bg-white py-2.5 text-[12.5px] font-extrabold text-[#3c2f28] hover:bg-[#faf4ec] cursor-pointer"
          >
            <ExternalLink className="h-4 w-4 text-[#b54c86]" />
            Preview Fullscreen Gift View Now
          </button>

          {/* Subtle Collapsed Advanced Backup Section (no JSON clutter!) */}
          <div className="border-t border-[#f0e7db] pt-2">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="flex w-full items-center justify-between px-1 py-1 text-[11.5px] font-bold text-[#8a7c71] hover:text-[#4a3a31] cursor-pointer"
            >
              <span>Advanced: Backup / Restore or Reset</span>
              {showAdvanced ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>

            {showAdvanced && (
              <div className="mt-2 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => downloadConfigJson(config)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-[#e0d4c6] bg-white py-2 text-[11.5px] font-bold text-[#3c2f28] hover:bg-[#faf4ec] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-[#2d8d9e]" />
                    Save Backup
                  </button>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-[#e0d4c6] bg-white py-2 text-[11.5px] font-bold text-[#3c2f28] hover:bg-[#faf4ec] cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5 text-[#9e62d1]" />
                    Load Backup
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(e) => handleImport(e.target.files?.[0] || null)}
                  />
                </div>
                {importError && (
                  <p className="text-center text-[11.5px] font-bold text-red-600">
                    {importError}
                  </p>
                )}
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm('Reset all customizations back to defaults?')) {
                        onReset();
                        onClose();
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11.5px] font-bold text-[#9c4c4c] hover:bg-[#faeaea] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset to defaults
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
