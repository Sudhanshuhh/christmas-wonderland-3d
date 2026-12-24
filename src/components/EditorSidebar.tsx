import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Footprints,
  Gift,
  GripVertical,
  Image as ImageIcon,
  Images,
  Mail,
  Music,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { THEME_PRESETS } from '../config/defaults';
import type { EditorSectionId, GiftConfig, ThemePresetId } from '../types';
import { compressImageFile } from '../utils/image';

interface EditorSidebarProps {
  config: GiftConfig;
  openSection: EditorSectionId | null;
  onToggleSection: (id: EditorSectionId) => void;
  onChange: (updater: (prev: GiftConfig) => GiftConfig) => void;
}

const OUTFIT_SWATCHES = [
  '#67b8e8',
  '#e63946',
  '#2d3345',
  '#1e6f5c',
  '#c084fc',
  '#f472b6',
  '#f59e0b',
  '#475569',
];

const WALK_FIELDS: Array<{
  key: keyof GiftConfig['walkLines'];
  label: string;
}> = [
  { key: 'opening', label: 'Opening line' },
  { key: 'handInHand', label: 'Hand in hand' },
  { key: 'throughTown', label: 'Through the town' },
  { key: 'inSnow', label: 'In the snow' },
  { key: 'beforePalace', label: 'Before the palace' },
  { key: 'penguins', label: 'By the penguins' },
  { key: 'atPalace', label: 'At the Ice Palace' },
  { key: 'atCarousel', label: 'At the carousel' },
];

export function EditorSidebar({
  config,
  openSection,
  onToggleSection,
  onChange,
}: EditorSidebarProps) {
  const bulkInputRef = useRef<HTMLInputElement>(null);
  const musicInputRef = useRef<HTMLInputElement>(null);
  const [dragPhotoIdx, setDragPhotoIdx] = useState<number | null>(null);
  const [swapSourceIdx, setSwapSourceIdx] = useState<number | null>(null);

  const swapPhotos = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= 13 || toIdx >= 13) return;
    onChange((prev) => {
      const next = [...prev.photos];
      const maxIdx = Math.max(fromIdx, toIdx);
      while (next.length <= maxIdx) {
        next.push({
          id: `empty-${next.length}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          name: `Frame ${next.length + 1}`,
          dataUrl: '',
        });
      }
      const temp = next[fromIdx];
      next[fromIdx] = next[toIdx];
      next[toIdx] = temp;
      return { ...prev, photos: next.slice(0, 13) };
    });
    setSwapSourceIdx(null);
  };

  const handleBulkPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remaining = Math.max(0, 13 - config.photos.length);
    const list = Array.from(files).slice(0, remaining);
    const compressed = await Promise.all(
      list.map(async (f) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: f.name,
        dataUrl: await compressImageFile(f, 820, 0.76),
      }))
    );
    onChange((prev) => ({
      ...prev,
      photos: [...prev.photos, ...compressed].slice(0, 13),
    }));
  };

  const handleSingleFramePhoto = async (index: number, file: File | null) => {
    if (!file) return;
    const dataUrl = await compressImageFile(file, 820, 0.76);
    onChange((prev) => {
      const next = [...prev.photos];
      while (next.length <= index) {
        next.push({
          id: `empty-${next.length}-${Date.now()}`,
          name: `Frame ${next.length + 1}`,
          dataUrl: '',
        });
      }
      next[index] = {
        id: `${Date.now()}-${index}`,
        name: file.name,
        dataUrl,
      };
      return { ...prev, photos: next.slice(0, 13) };
    });
  };

  const handleMusicUpload = (file: File | null) => {
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      alert('Audio file must be under 25 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      onChange((prev) => ({
        ...prev,
        musicEnabled: true,
        customMusicDataUrl: String(reader.result),
        customMusicName: file.name,
      }));
    };
    reader.readAsDataURL(file);
  };

  const insertToken = (
    field: 'coverTagline' | 'letterHeading' | 'letterBody' | 'letterSignOff',
    token: '{NAME}' | '{SENDER_NAME}'
  ) => {
    onChange((prev) => ({
      ...prev,
      [field]: `${prev[field]}${prev[field].endsWith(' ') || prev[field] === '' ? '' : ' '}${token}`,
    }));
  };

  const renderCard = (
    id: EditorSectionId,
    stepNum: number,
    iconBg: string,
    icon: React.ReactNode,
    title: string,
    subtitle: string,
    badge: string | null,
    content: React.ReactNode
  ) => {
    const isOpen = openSection === id;
    return (
      <section
        className={`rounded-2xl border transition-all duration-200 ${
          isOpen
            ? 'border-[#d8c4f4] bg-white shadow-[0_6px_22px_rgba(92,58,120,0.08)]'
            : 'border-[#ebe2d5] bg-[#fffdf9] hover:border-[#dccfbe]'
        }`}
      >
        <button
          type="button"
          onClick={() => onToggleSection(id)}
          className="flex w-full items-center gap-3 px-4 py-3.5 text-left"
        >
          <span className="text-[11px] font-bold text-[#a39486] w-3.5 shrink-0">
            {stepNum}
          </span>
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm ${iconBg}`}
          >
            {icon}
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14px] font-extrabold text-[#2e241f]">
              {title}
            </div>
            <div className="truncate text-[11.5px] font-medium text-[#8a7c71]">
              {subtitle}
            </div>
          </div>
          {badge && (
            <span className="shrink-0 rounded-full bg-[#f5efe6] px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-[#957c63]">
              {badge}
            </span>
          )}
          <span className="shrink-0 text-[#9c8f83]">
            {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </span>
        </button>
        {isOpen && (
          <div className="border-t border-[#f2ece2] px-4 pb-4 pt-3.5 space-y-3.5">
            {content}
          </div>
        )}
      </section>
    );
  };

  const filledPhotoCount = config.photos.filter((p) => p.dataUrl).length;

  return (
    <aside className="studio-scroll flex h-full w-full flex-col gap-2.5 overflow-y-auto px-3.5 py-4 lg:w-[375px] xl:w-[400px] lg:border-r lg:border-[#e9e0d3] bg-[#faf6f0]">
      {/* 1. Who is it for? */}
      {renderCard(
        'who',
        1,
        'bg-gradient-to-br from-[#e27ca8] to-[#b54c86]',
        <Users className="h-4 w-4" />,
        'Who is it for?',
        'Their name and yours',
        null,
        <>
          <div>
            <label className="mb-1 block text-[11.5px] font-bold text-[#6e5c50]">
              Their name
            </label>
            <input
              type="text"
              value={config.theirName}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, theirName: e.target.value }))
              }
              placeholder="e.g. Anshi"
              className="w-full rounded-xl border border-[#e6ddd1] bg-[#fcfaf7] px-3.5 py-2.5 text-[14px] font-semibold text-[#2b221e] outline-none transition focus:border-[#b983e0] focus:bg-white focus:ring-2 focus:ring-[#e8d5f7]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11.5px] font-bold text-[#6e5c50]">
              Your name
            </label>
            <input
              type="text"
              value={config.yourName}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, yourName: e.target.value }))
              }
              placeholder="e.g. Sudhan"
              className="w-full rounded-xl border border-[#e6ddd1] bg-[#fcfaf7] px-3.5 py-2.5 text-[14px] font-semibold text-[#2b221e] outline-none transition focus:border-[#b983e0] focus:bg-white focus:ring-2 focus:ring-[#e8d5f7]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <span className="mb-1.5 block text-[11px] font-bold text-[#7c6a5d]">
                {config.theirName || 'Their'} coat
              </span>
              <div className="flex flex-wrap gap-1.5">
                {OUTFIT_SWATCHES.map((col) => (
                  <button
                    key={`her-${col}`}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({ ...prev, theirOutfitColor: col }))
                    }
                    className={`h-5 w-5 rounded-full border-2 transition ${
                      config.theirOutfitColor === col
                        ? 'scale-110 border-[#2b221e]'
                        : 'border-white shadow-sm'
                    }`}
                    style={{ backgroundColor: col }}
                    title={col}
                  />
                ))}
              </div>
            </div>
            <div>
              <span className="mb-1.5 block text-[11px] font-bold text-[#7c6a5d]">
                {config.yourName || 'Your'} coat
              </span>
              <div className="flex flex-wrap gap-1.5">
                {OUTFIT_SWATCHES.map((col) => (
                  <button
                    key={`him-${col}`}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({ ...prev, yourOutfitColor: col }))
                    }
                    className={`h-5 w-5 rounded-full border-2 transition ${
                      config.yourOutfitColor === col
                        ? 'scale-110 border-[#2b221e]'
                        : 'border-white shadow-sm'
                    }`}
                    style={{ backgroundColor: col }}
                    title={col}
                  />
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* 2. Cover */}
      {renderCard(
        'cover',
        2,
        'bg-gradient-to-br from-[#a878e2] to-[#7950c9]',
        <Gift className="h-4 w-4" />,
        'Cover',
        'The first screen they see',
        'STEP 1',
        <>
          <div>
            <label className="mb-1 block text-[11.5px] font-bold text-[#6e5c50]">
              Big title
            </label>
            <input
              type="text"
              value={config.coverTitle}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, coverTitle: e.target.value }))
              }
              className="w-full rounded-xl border border-[#e6ddd1] bg-[#fcfaf7] px-3.5 py-2 text-[13.5px] font-semibold outline-none focus:border-[#b983e0] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11.5px] font-bold text-[#6e5c50]">
              Line on the gift box
            </label>
            <input
              type="text"
              value={config.coverTagline}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, coverTagline: e.target.value }))
              }
              className="w-full rounded-xl border border-[#e6ddd1] bg-[#fcfaf7] px-3.5 py-2 text-[13.5px] font-semibold outline-none focus:border-[#b983e0] focus:bg-white"
            />
            <div className="mt-1.5 flex items-center gap-1.5">
              <span className="text-[10.5px] text-[#8a7c71]">Insert:</span>
              <button
                type="button"
                onClick={() => insertToken('coverTagline', '{NAME}')}
                className="rounded-md bg-[#f5efe6] px-2 py-0.5 text-[10.5px] font-bold text-[#6e5c50] hover:bg-[#eadfce]"
              >
                + Their name
              </button>
              <button
                type="button"
                onClick={() => insertToken('coverTagline', '{SENDER_NAME}')}
                className="rounded-md bg-[#f5efe6] px-2 py-0.5 text-[10.5px] font-bold text-[#6e5c50] hover:bg-[#eadfce]"
              >
                + Your name
              </button>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[11.5px] font-bold text-[#6e5c50]">
              Button text
            </label>
            <input
              type="text"
              value={config.coverButtonText}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, coverButtonText: e.target.value }))
              }
              className="w-full rounded-xl border border-[#e6ddd1] bg-[#fcfaf7] px-3.5 py-2 text-[13.5px] font-semibold outline-none focus:border-[#b983e0] focus:bg-white"
            />
          </div>
          <div className="flex items-center justify-between rounded-xl bg-[#faf6f0] px-3 py-2">
            <span className="text-[12px] font-bold text-[#5e4d42]">
              Show Christmas countdown
            </span>
            <input
              type="checkbox"
              checked={config.countdownEnabled}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  countdownEnabled: e.target.checked,
                }))
              }
              className="h-4 w-4 accent-[#b54c86]"
            />
          </div>
          {config.countdownEnabled && (
            <div>
              <label className="mb-1 block text-[11.5px] font-bold text-[#6e5c50]">
                Countdown target date
              </label>
              <input
                type="datetime-local"
                value={config.countdownDate}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    countdownDate: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-[#e6ddd1] bg-[#fcfaf7] px-3 py-2 text-[12.5px] font-semibold outline-none focus:border-[#b983e0]"
              />
            </div>
          )}
        </>
      )}

      {/* 3. The walk */}
      {renderCard(
        'walk',
        3,
        'bg-gradient-to-br from-[#e27ca8] to-[#cf4b6b]',
        <Footprints className="h-4 w-4" />,
        'The walk',
        'Lines that appear as you walk through town',
        'STEP 2',
        <div className="space-y-2.5">
          {WALK_FIELDS.map((field, idx) => (
            <div key={field.key}>
              <label className="mb-1 flex items-center gap-1.5 text-[11.5px] font-bold text-[#6e5c50]">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#e63946] text-[9.5px] font-extrabold text-white">
                  {idx + 1}
                </span>
                {field.label}
              </label>
              <input
                type="text"
                value={config.walkLines[field.key]}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    walkLines: {
                      ...prev.walkLines,
                      [field.key]: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-[#e6ddd1] bg-[#fcfaf7] px-3 py-2 text-[13px] font-semibold outline-none focus:border-[#cf4b6b] focus:bg-white"
              />
            </div>
          ))}
        </div>
      )}

      {/* 4. Museum of Us */}
      {renderCard(
        'museum',
        4,
        'bg-gradient-to-br from-[#9e62d1] to-[#cf59a5]',
        <ImageIcon className="h-4 w-4" />,
        'Museum of Us',
        '13 frames in the Ice Palace, one for each photo',
        'STEP 3',
        <div className="space-y-2.5">
          <p className="text-[11.5px] leading-relaxed text-[#7c6a5d]">
            Photo 1 hangs in frame 1, photo 2 in frame 2, and so on. Drag frames,
            use arrows, or click Swap to switch any two photos.
          </p>
          {swapSourceIdx !== null && (
            <div className="flex items-center justify-between rounded-xl bg-[#f4ebfc] px-3 py-1.5 text-[11px] font-bold text-[#6c3ba1]">
              <span>Swapping Frame #{swapSourceIdx + 1} — pick another frame</span>
              <button
                type="button"
                onClick={() => setSwapSourceIdx(null)}
                className="underline cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
          <div className="max-h-72 space-y-2 overflow-y-auto pr-1 studio-scroll">
            {Array.from({ length: 13 }).map((_, idx) => {
              const photo = config.photos[idx];
              const isSwapSelected = swapSourceIdx === idx;
              return (
                <div
                  key={idx}
                  draggable
                  onDragStart={() => setDragPhotoIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragPhotoIdx !== null) swapPhotos(dragPhotoIdx, idx);
                    setDragPhotoIdx(null);
                  }}
                  onDragEnd={() => setDragPhotoIdx(null)}
                  className={`flex items-center gap-2 rounded-xl border p-2 transition ${
                    isSwapSelected
                      ? 'border-[#9e62d1] bg-[#f8f2fe] ring-1 ring-[#9e62d1]'
                      : 'border-[#eee5d8] bg-[#fcfaf7]'
                  }`}
                >
                  <GripVertical className="h-3.5 w-3.5 shrink-0 text-[#c1b2a1] cursor-grab" />
                  <label
                    className="relative flex h-12 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-[#cbbba7] bg-[#f5efe6] text-[9.5px] font-extrabold text-[#8a7665] hover:border-[#9e62d1]"
                    title="Upload photo for this frame"
                  >
                    {photo?.dataUrl ? (
                      <img
                        src={photo.dataUrl}
                        alt={`Frame ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      `#${idx + 1}`
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleSingleFramePhoto(idx, e.target.files?.[0] || null)
                      }
                    />
                  </label>
                  <div className="min-w-0 flex-1">
                    <div className="mb-0.5 text-[10.5px] font-bold text-[#8a7665]">
                      Frame {idx + 1} caption
                    </div>
                    <input
                      type="text"
                      value={config.frameCaptions[idx] || ''}
                      onChange={(e) =>
                        onChange((prev) => {
                          const next = [...prev.frameCaptions];
                          next[idx] = e.target.value;
                          return { ...prev, frameCaptions: next };
                        })
                      }
                      className="w-full rounded-lg border border-[#e6ddd1] bg-white px-2.5 py-1 text-[12px] font-semibold outline-none focus:border-[#9e62d1]"
                    />
                  </div>
                  <div className="flex flex-col gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => swapPhotos(idx, idx - 1)}
                      className="rounded bg-white p-0.5 text-[#6e5c50] hover:bg-[#eee5d8] disabled:opacity-30 cursor-pointer"
                      title="Swap with previous frame"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (swapSourceIdx === null) setSwapSourceIdx(idx);
                        else if (swapSourceIdx === idx) setSwapSourceIdx(null);
                        else swapPhotos(swapSourceIdx, idx);
                      }}
                      className={`rounded p-0.5 cursor-pointer ${
                        isSwapSelected
                          ? 'bg-[#9e62d1] text-white'
                          : 'bg-white text-[#9e62d1] hover:bg-[#f2e8fc]'
                      }`}
                      title={
                        swapSourceIdx === null
                          ? 'Pick this photo to swap with another'
                          : isSwapSelected
                          ? 'Cancel swap'
                          : `Swap with Frame #${swapSourceIdx + 1}`
                      }
                    >
                      <ArrowLeftRight className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === 12}
                      onClick={() => swapPhotos(idx, idx + 1)}
                      className="rounded bg-white p-0.5 text-[#6e5c50] hover:bg-[#eee5d8] disabled:opacity-30 cursor-pointer"
                      title="Swap with next frame"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Santa and the letter */}
      {renderCard(
        'letter',
        5,
        'bg-gradient-to-br from-[#be75d4] to-[#9b51b8]',
        <Mail className="h-4 w-4" />,
        'Santa and the letter',
        'Santa brings your letter at the end',
        'STEP 4',
        <>
          <div>
            <label className="mb-1 block text-[11.5px] font-bold text-[#6e5c50]">
              Letter heading
            </label>
            <input
              type="text"
              value={config.letterHeading}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, letterHeading: e.target.value }))
              }
              className="w-full rounded-xl border border-[#e6ddd1] bg-[#fcfaf7] px-3 py-2 text-[13px] font-semibold outline-none focus:border-[#9b51b8] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11.5px] font-bold text-[#6e5c50]">
              Your letter
            </label>
            <textarea
              rows={5}
              value={config.letterBody}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, letterBody: e.target.value }))
              }
              className="w-full resize-y rounded-xl border border-[#e6ddd1] bg-[#fcfaf7] px-3 py-2 text-[12.5px] leading-relaxed font-medium outline-none focus:border-[#9b51b8] focus:bg-white"
            />
            <div className="mt-1 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => insertToken('letterBody', '{NAME}')}
                className="rounded-md bg-[#f5efe6] px-2 py-0.5 text-[10.5px] font-bold text-[#6e5c50] hover:bg-[#eadfce]"
              >
                + Their name
              </button>
              <button
                type="button"
                onClick={() => insertToken('letterBody', '{SENDER_NAME}')}
                className="rounded-md bg-[#f5efe6] px-2 py-0.5 text-[10.5px] font-bold text-[#6e5c50] hover:bg-[#eadfce]"
              >
                + Your name
              </button>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[11.5px] font-bold text-[#6e5c50]">
              Signed
            </label>
            <input
              type="text"
              value={config.letterSignOff}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, letterSignOff: e.target.value }))
              }
              className="w-full rounded-xl border border-[#e6ddd1] bg-[#fcfaf7] px-3 py-2 text-[13px] font-semibold outline-none focus:border-[#9b51b8] focus:bg-white"
            />
          </div>
          <div className="rounded-xl border border-[#f8cfe0] bg-[#fff5f9] p-3">
            <label className="mb-1 block text-[11.5px] font-bold text-[#a63464]">
              Mistletoe Kiss popup message
            </label>
            <input
              type="text"
              value={config.kissMessage}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, kissMessage: e.target.value }))
              }
              placeholder="At least we did it virtually"
              className="w-full rounded-lg border border-[#f2c1d6] bg-white px-3 py-2 text-[13px] font-semibold text-[#5a223a] outline-none focus:border-[#ec4899]"
            />
          </div>
        </>
      )}

      {/* 6. Music */}
      {renderCard(
        'music',
        6,
        'bg-gradient-to-br from-[#9e62d1] to-[#6366f1]',
        <Music className="h-4 w-4" />,
        'Music',
        config.customMusicName
          ? `Custom: ${config.customMusicName}`
          : 'Default track: Kashish',
        'FREE',
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-xl bg-[#faf6f0] px-3 py-2">
            <span className="text-[12px] font-bold text-[#5e4d42]">
              Play background music
            </span>
            <input
              type="checkbox"
              checked={config.musicEnabled}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  musicEnabled: e.target.checked,
                }))
              }
              className="h-4 w-4 accent-[#7950c9]"
            />
          </div>
          <div className="flex items-center justify-between rounded-xl bg-[#faf6f0] px-3 py-2">
            <span className="text-[12px] font-bold text-[#5e4d42]">
              Chimes, fireworks & shutter SFX
            </span>
            <input
              type="checkbox"
              checked={config.sfxEnabled}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, sfxEnabled: e.target.checked }))
              }
              className="h-4 w-4 accent-[#7950c9]"
            />
          </div>
          <div className="rounded-xl border border-dashed border-[#d6c9ba] bg-[#fcfaf7] p-3 text-center">
            <p className="mb-2 text-[11.5px] font-medium text-[#7c6a5d]">
              {config.customMusicName
                ? `Active track: ${config.customMusicName}`
                : 'Default: Kashish. Upload your own .mp3 / .wav / .ogg audio (up to 25 MB) to replace it.'}
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => musicInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2e241f] px-3 py-1.5 text-[11.5px] font-bold text-white hover:bg-[#463830]"
              >
                <Upload className="h-3.5 w-3.5" />
                Choose audio
              </button>
              {config.customMusicDataUrl && (
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      customMusicDataUrl: null,
                      customMusicName: null,
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-[#f3e6e6] px-2.5 py-1.5 text-[11.5px] font-bold text-[#b91c1c]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Use default
                </button>
              )}
            </div>
            <input
              ref={musicInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => handleMusicUpload(e.target.files?.[0] || null)}
            />
          </div>
        </div>
      )}

      {/* 7. Photos */}
      {renderCard(
        'photos',
        7,
        'bg-gradient-to-br from-[#e75b7c] to-[#b8325f]',
        <Images className="h-4 w-4" />,
        'Photos',
        `${filledPhotoCount} of 13 pictures uploaded`,
        'UP TO 13',
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => bulkInputRef.current?.click()}
            disabled={config.photos.length >= 13}
            className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#d9c7b6] bg-[#fcfaf7] py-3 text-[13px] font-bold text-[#4a3a31] transition hover:border-[#e75b7c] hover:bg-white disabled:opacity-50"
          >
            <Upload className="h-4 w-4 text-[#e75b7c]" />
            Add photos ({filledPhotoCount}/13)
          </button>
          <input
            ref={bulkInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => handleBulkPhotos(e.target.files)}
          />
          {config.photos.length > 0 && (
            <>
              <p className="text-[11px] font-semibold text-[#8a7c71]">
                Drag a tile onto another or tap the swap button to reorder frames.
              </p>
              <div className="grid grid-cols-3 gap-2">
                {config.photos.map((photo, idx) => {
                  const isSwapSelected = swapSourceIdx === idx;
                  return (
                    <div
                      key={photo.id}
                      draggable
                      onDragStart={() => setDragPhotoIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragPhotoIdx !== null) swapPhotos(dragPhotoIdx, idx);
                        setDragPhotoIdx(null);
                      }}
                      onDragEnd={() => setDragPhotoIdx(null)}
                      className={`group relative aspect-square overflow-hidden rounded-xl border bg-[#f5efe6] cursor-grab active:cursor-grabbing ${
                        isSwapSelected
                          ? 'border-[#9e62d1] ring-2 ring-[#9e62d1]'
                          : 'border-[#e6ddd1]'
                      }`}
                    >
                      {photo.dataUrl ? (
                        <img
                          src={photo.dataUrl}
                          alt={photo.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[11px] font-bold text-[#9c8c7c]">
                          #{idx + 1}
                        </div>
                      )}
                      <span className="absolute left-1 top-1 rounded-md bg-black/65 px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (swapSourceIdx === null) setSwapSourceIdx(idx);
                          else if (swapSourceIdx === idx) setSwapSourceIdx(null);
                          else swapPhotos(swapSourceIdx, idx);
                        }}
                        className={`absolute bottom-1 left-1 rounded-md p-1 text-white transition cursor-pointer ${
                          isSwapSelected
                            ? 'bg-[#9e62d1] opacity-100'
                            : 'bg-black/60 opacity-0 group-hover:opacity-100'
                        }`}
                        title={
                          swapSourceIdx === null
                            ? 'Swap this photo with another'
                            : isSwapSelected
                            ? 'Cancel swap'
                            : `Swap with #${swapSourceIdx + 1}`
                        }
                      >
                        <ArrowLeftRight className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            photos: prev.photos.filter((_, i) => i !== idx),
                          }))
                        }
                        className="absolute right-1 top-1 rounded-md bg-red-600/90 p-1 text-white opacity-0 transition group-hover:opacity-100 cursor-pointer"
                        title="Remove photo"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* 8. Atmosphere & Theme */}
      {renderCard(
        'theme',
        8,
        'bg-gradient-to-br from-[#2d8d9e] to-[#235d96]',
        <Sparkles className="h-4 w-4" />,
        'Sky & Atmosphere',
        'Aurora palette and snowfall',
        'STYLE',
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(THEME_PRESETS) as ThemePresetId[]).map((presetId) => {
              const p = THEME_PRESETS[presetId];
              const active = config.themePreset === presetId;
              return (
                <button
                  key={presetId}
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({ ...prev, themePreset: presetId }))
                  }
                  className={`flex items-center gap-2 rounded-xl border p-2 text-left transition ${
                    active
                      ? 'border-[#2e241f] bg-white shadow-sm ring-1 ring-[#2e241f]'
                      : 'border-[#e8dfd3] bg-[#fcfaf7] hover:bg-white'
                  }`}
                >
                  <span
                    className="h-7 w-7 shrink-0 rounded-lg shadow-inner"
                    style={{ background: p.swatch }}
                  />
                  <span className="text-[11.5px] font-extrabold text-[#2e241f] leading-tight">
                    {p.label}
                  </span>
                </button>
              );
            })}
          </div>
          <div>
            <div className="mb-1 flex justify-between text-[11.5px] font-bold text-[#6e5c50]">
              <span>Snowfall intensity</span>
              <span>{Math.round(config.snowIntensity * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.3}
              max={1.8}
              step={0.1}
              value={config.snowIntensity}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  snowIntensity: parseFloat(e.target.value),
                }))
              }
              className="w-full accent-[#2d8d9e]"
            />
          </div>
        </div>
      )}
    </aside>
  );
}
