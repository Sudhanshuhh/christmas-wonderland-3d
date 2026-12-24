import { Heart, Sparkles, X } from 'lucide-react';
import { applyTokens } from '../config/defaults';
import type { GiftConfig } from '../types';

interface LetterModalProps {
  config: GiftConfig;
  hugSent: boolean;
  onSendHug: () => void;
  onClose: () => void;
}

export function LetterModal({
  config,
  hugSent,
  onSendHug,
  onClose,
}: LetterModalProps) {
  const heading = applyTokens(config.letterHeading, config.theirName, config.yourName);
  const body = applyTokens(config.letterBody, config.theirName, config.yourName);
  const signOff = applyTokens(config.letterSignOff, config.theirName, config.yourName);
  const hugMsg = applyTokens(config.hugSentMessage, config.theirName, config.yourName);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <div className="animate-pop-in relative w-full max-w-md rounded-3xl border border-[#f2dfd0] bg-[#fffaf4] p-7 text-center shadow-[0_24px_80px_rgba(0,0,0,0.45)]">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full bg-[#f3e9de] p-1.5 text-[#7a6457] transition hover:bg-[#e8d9c8]"
          title="Close letter"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#fdecef] px-3 py-1 text-[11px] font-extrabold tracking-wide text-[#b91c47]">
          <Sparkles className="h-3.5 w-3.5" />
          From Santa&apos;s Sleigh
        </div>

        <h3 className="font-festive text-2xl sm:text-3xl text-[#8f1d32]">
          {heading}
        </h3>

        <div className="font-letter mt-4 max-h-56 overflow-y-auto whitespace-pre-line text-[14.5px] leading-relaxed text-[#4b3832] studio-scroll px-1">
          {body}
        </div>

        <p className="font-letter mt-4 text-right text-[14px] font-semibold italic text-[#7a3c42]">
          {signOff}
        </p>

        <div className="mt-6 flex flex-col items-center gap-2.5">
          <button
            type="button"
            onClick={onSendHug}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#d62849] to-[#e84a70] px-6 py-3 text-[14px] font-extrabold text-white shadow-lg shadow-[#d62849]/30 transition hover:scale-[1.02] active:scale-95 cursor-pointer"
          >
            <Heart className={`h-4 w-4 ${hugSent ? 'fill-white' : ''}`} />
            {hugSent ? 'Hug sent' : config.hugButtonLabel}
          </button>

          {hugSent && (
            <p className="text-[12px] font-bold text-[#9c3048]">{hugMsg}</p>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-full border border-[#e3d4c3] bg-white px-6 py-2.5 text-[13px] font-bold text-[#4e3d35] transition hover:bg-[#faf3eb] cursor-pointer"
          >
            Keep exploring the wonderland
          </button>
        </div>

        <p className="mt-4 text-[11px] font-semibold text-[#ad9b8d]">
          {config.footerCredit}
        </p>
      </div>
    </div>
  );
}
