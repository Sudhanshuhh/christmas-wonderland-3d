import { Monitor, RotateCcw, Smartphone } from 'lucide-react';
import type { ReactNode } from 'react';

interface PreviewFrameProps {
  device: 'desktop' | 'phone';
  onDeviceChange: (device: 'desktop' | 'phone') => void;
  onReplay: () => void;
  children: ReactNode;
}

export function PreviewFrame({
  device,
  onDeviceChange,
  onReplay,
  children,
}: PreviewFrameProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-[#f4eee5] px-4 py-4 sm:px-6">
      {/* Device Switcher Pill */}
      <div className="mb-3 inline-flex items-center rounded-full border border-[#e3d8c9] bg-white p-1 shadow-sm">
        <button
          type="button"
          onClick={() => onDeviceChange('phone')}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-bold transition cursor-pointer ${
            device === 'phone'
              ? 'bg-[#2e241f] text-white shadow'
              : 'text-[#6e5d52] hover:text-[#2e241f]'
          }`}
        >
          <Smartphone className="h-3.5 w-3.5" />
          Phone
        </button>
        <button
          type="button"
          onClick={() => onDeviceChange('desktop')}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-bold transition cursor-pointer ${
            device === 'desktop'
              ? 'bg-[#2e241f] text-white shadow'
              : 'text-[#6e5d52] hover:text-[#2e241f]'
          }`}
        >
          <Monitor className="h-3.5 w-3.5" />
          Desktop
        </button>
      </div>

      {/* Interactive Preview Bezel */}
      <div
        className={`relative shrink-0 overflow-hidden shadow-[0_24px_70px_rgba(34,26,20,0.22)] transition-all duration-300 ${
          device === 'phone'
            ? 'h-[620px] w-[320px] rounded-[36px] border-[8px] border-[#1f1a18] bg-[#0b132b]'
            : 'min-h-[380px] h-[440px] sm:h-[500px] xl:h-[560px] w-full max-w-[920px] rounded-2xl border border-[#e1d6c8] bg-[#0b132b]'
        }`}
      >
        {device === 'desktop' && (
          <div className="flex h-7 items-center gap-1.5 border-b border-[#ece3d6] bg-[#faf7f2] px-3.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </div>
        )}
        <div
          className={`relative w-full ${
            device === 'desktop' ? 'h-[calc(100%-28px)]' : 'h-full'
          }`}
        >
          {children}
        </div>
      </div>

      {/* Hint & Replay button */}
      <p className="mt-3 text-center text-[12px] font-medium text-[#8a7a6c]">
        Tap through it yourself. It changes as you type, and opening a section
        turns it to that part.
      </p>
      <button
        type="button"
        onClick={onReplay}
        className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#dfd3c4] bg-white px-4 py-1.5 text-[12px] font-bold text-[#4a3a31] shadow-sm transition hover:bg-[#faf5ee] cursor-pointer"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Replay from the start
      </button>
    </div>
  );
}
