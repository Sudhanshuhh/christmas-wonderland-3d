import { Download, X } from 'lucide-react';

interface PolaroidModalProps {
  polaroidUrl: string;
  theirName: string;
  yourName: string;
  caption: string;
  onClose: () => void;
}

export function PolaroidModal({
  polaroidUrl,
  theirName,
  yourName,
  caption,
  onClose,
}: PolaroidModalProps) {
  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = polaroidUrl;
    a.download = `instant-christmas-${(theirName || 'memory').toLowerCase()}.png`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="animate-pop-in relative w-full max-w-xs -rotate-1 rounded-xl bg-[#fffdf8] p-3.5 pb-5 shadow-[0_28px_80px_rgba(0,0,0,0.55)]">
        <button
          type="button"
          onClick={onClose}
          className="absolute -right-2.5 -top-2.5 rounded-full bg-[#1e293b] p-1.5 text-white shadow-md hover:bg-black"
          title="Close photo"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="overflow-hidden rounded-md border border-[#eadfce] bg-[#0f172a]">
          <img
            src={polaroidUrl}
            alt={caption}
            className="block w-full h-auto"
          />
        </div>

        <p className="font-script mt-3 text-center text-3xl text-[#3d2521]">
          {caption}
        </p>
        <p className="text-center text-[11px] font-bold text-[#9c524f]">
          {theirName} &amp; {yourName} · Merry Christmas
        </p>

        <button
          type="button"
          onClick={handleDownload}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#d62849] px-5 py-2.5 text-[13px] font-extrabold text-white shadow-md hover:bg-[#be1e3d] cursor-pointer"
        >
          <Download className="h-4 w-4" />
          Save photo
        </button>
      </div>
    </div>
  );
}
