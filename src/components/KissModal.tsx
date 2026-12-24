import { useEffect } from 'react';
import { Heart, Sparkles, X } from 'lucide-react';
import { applyTokens } from '../config/defaults';
import type { GiftConfig } from '../types';

interface KissModalProps {
  config: GiftConfig;
  stormKey: number;
  onKissAgain: () => void;
  onClose: () => void;
}

const HEART_EMOJIS = ['❤️', '💖', '💕', '💗', '💓', '💞', '💘', '🥰', '✨'];

export function KissModal({
  config,
  stormKey,
  onKissAgain,
  onClose,
}: KissModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const heading = applyTokens(config.kissHeading, config.theirName, config.yourName);
  const message = applyTokens(config.kissMessage, config.theirName, config.yourName);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#230b19]/58 p-4 backdrop-blur-sm overflow-hidden">
      {/* Full-Screen Floating Hearts Storm */}
      <div
        key={stormKey}
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        {Array.from({ length: 48 }).map((_, i) => {
          const left = ((i * 37.3 + (stormKey * 13)) % 98) + 1;
          const delay = (i % 12) * 0.24;
          const dur = 2.9 + (i % 5) * 0.55;
          const drift = (i % 2 === 0 ? 1 : -1) * (18 + (i * 19) % 85);
          const size = 20 + (i % 4) * 10;
          return (
            <span
              key={i}
              className="animate-kiss-heart fixed -bottom-10 select-none"
              style={
                {
                  left: `${left}%`,
                  fontSize: `${size}px`,
                  animationDelay: `${delay}s`,
                  '--dur': `${dur}s`,
                  '--drift': `${drift}px`,
                } as React.CSSProperties
              }
            >
              {HEART_EMOJIS[i % HEART_EMOJIS.length]}
            </span>
          );
        })}
      </div>

      {/* Romantic Popup Card */}
      <div className="animate-pop-in relative z-10 w-full max-w-sm rounded-3xl border border-[#ffc2d6] bg-gradient-to-b from-[#fff7fa] to-[#ffeaf1] p-7 text-center shadow-[0_24px_80px_rgba(219,39,119,0.4)]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close kiss popup"
          title="Close"
          className="absolute right-4 top-4 rounded-full bg-white/80 p-1.5 text-[#a14668] transition hover:bg-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#ff4d94] to-[#e11d48] text-white shadow-lg shadow-[#ff4d94]/40">
          <Heart className="h-7 w-7 fill-white animate-pulse" />
        </div>

        <div className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-[#ffdce8] px-3 py-0.5 text-[10.5px] font-extrabold tracking-wide text-[#b91c5c]">
          <Sparkles className="h-3 w-3" />
          {heading}
        </div>

        <h3 className="font-festive mt-1 text-3xl leading-snug text-[#8f1d45]">
          {message}
        </h3>

        <p className="mt-2.5 text-[13px] font-bold text-[#9c4c6b]">
          {config.theirName} &amp; {config.yourName} · Merry Christmas
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onKissAgain}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ec4899] to-[#e11d48] px-6 py-3 text-[14px] font-extrabold text-white shadow-lg shadow-[#ec4899]/35 transition hover:scale-[1.02] active:scale-95 cursor-pointer"
          >
            <Heart className="h-4 w-4 fill-white" />
            Kiss again under the mistletoe
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-full border border-[#f5c0d3] bg-white px-6 py-2.5 text-[13px] font-bold text-[#7c3550] transition hover:bg-[#fff0f5] cursor-pointer"
          >
            Keep exploring the wonderland
          </button>
        </div>
      </div>
    </div>
  );
}
