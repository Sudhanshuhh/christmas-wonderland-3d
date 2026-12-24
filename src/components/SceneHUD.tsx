import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  DoorOpen,
  Gift,
  Heart,
  Mail,
  Minus,
  Music,
  Navigation,
  Plus,
  Sparkles,
  VolumeX,
  Zap,
} from 'lucide-react';
import { LANDMARKS, applyTokens } from '../config/defaults';
import type { GiftConfig, SceneSnapshot } from '../types';

interface SceneHUDProps {
  config: GiftConfig;
  snapshot: SceneSnapshot;
  isPhone: boolean;
  flashActive: boolean;
  heartBurstId: number;
  onStartGift: () => void;
  onToggleMusic: () => void;
  onOpenLetter: () => void;
  onPhoto: () => void;
  onFireworks: () => void;
  onToggleJog: () => void;
  onHug: () => void;
  onKiss: () => void;
  onZoom: (delta: number) => void;
  onJoystick: (x: number, y: number) => void;
  onGoToNext: () => void;
  onExitMuseum: () => void;
  onCycleFrame: (delta: number) => void;
}

function useCountdown(targetIso: string) {
  const [text, setText] = useState('0 days 0 hrs 0 min 0 sec');
  useEffect(() => {
    const tick = () => {
      const target = new Date(targetIso).getTime();
      const diff = Math.max(0, target - Date.now());
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setText(`${d} days ${h} hrs ${m} min ${s} sec`);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [targetIso]);
  return text;
}

export function SceneHUD({
  config,
  snapshot,
  isPhone,
  flashActive,
  heartBurstId,
  onStartGift,
  onToggleMusic,
  onOpenLetter,
  onPhoto,
  onFireworks,
  onToggleJog,
  onHug,
  onKiss,
  onZoom,
  onJoystick,
  onGoToNext,
  onExitMuseum,
  onCycleFrame,
}: SceneHUDProps) {
  const countdown = useCountdown(config.countdownDate);
  const joyBaseRef = useRef<HTMLDivElement>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyActive = useRef(false);

  const handleJoyStart = (e: React.PointerEvent) => {
    joyActive.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    updateJoy(e.clientX, e.clientY);
  };
  const handleJoyMove = (e: React.PointerEvent) => {
    if (!joyActive.current) return;
    updateJoy(e.clientX, e.clientY);
  };
  const handleJoyEnd = () => {
    joyActive.current = false;
    setJoyKnob({ x: 0, y: 0 });
    onJoystick(0, 0);
  };
  const updateJoy = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    onJoystick(dx / maxR, dy / maxR);
  };

  const tagline = applyTokens(config.coverTagline, config.theirName, config.yourName);
  const totalStops = LANDMARKS.length;
  const doneCount = Math.min(totalStops, snapshot.visitedLandmarks.length);
  const activeCap =
    snapshot.activeFrameIndex !== null
      ? applyTokens(
          config.frameCaptions[snapshot.activeFrameIndex] ||
            `Memory ${snapshot.activeFrameIndex + 1}`,
          config.theirName,
          config.yourName
        )
      : null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      {/* Camera Shutter Flash */}
      {flashActive && (
        <div className="animate-flash absolute inset-0 z-50 bg-white" />
      )}

      {/* Floating Hearts Burst on Hug */}
      {heartBurstId > 0 && (
        <div key={heartBurstId} className="absolute inset-0 z-40 overflow-hidden">
          {Array.from({ length: 16 }).map((_, i) => (
            <span
              key={i}
              className="animate-float-heart absolute bottom-20 text-2xl"
              style={
                {
                  left: `${18 + ((i * 39) % 64)}%`,
                  animationDelay: `${(i % 5) * 0.12}s`,
                  '--drift': `${(i % 2 === 0 ? 1 : -1) * (20 + (i * 11) % 60)}px`,
                } as React.CSSProperties
              }
            >
              {i % 3 === 0 ? '💖' : i % 3 === 1 ? '❄️' : '✨'}
            </span>
          ))}
        </div>
      )}

      {/* Top Header: Merry Christmas Title + Countdown + Objective Pill */}
      <div className="absolute left-0 right-0 top-3 z-20 flex flex-col items-center gap-1.5 px-14 text-center">
        <h2
          className={`font-christmas font-bold tracking-wide text-white text-shadow-gold ${
            isPhone ? 'text-2xl leading-none' : 'text-3xl sm:text-4xl leading-none'
          }`}
        >
          {config.coverTitle}
        </h2>

        {config.countdownEnabled && (
          <div className="rounded-full bg-black/55 px-3 py-0.5 text-[10.5px] font-bold tracking-wide text-white/95 backdrop-blur-sm border border-white/15">
            {countdown}
          </div>
        )}

        {snapshot.phase === 'explore' && (
          <button
            type="button"
            onClick={onGoToNext}
            className="pointer-events-auto mt-0.5 inline-flex items-center gap-2 rounded-full bg-[#0f172a]/78 px-3 py-1 text-[11px] font-bold text-white shadow-lg backdrop-blur-md border border-white/15 hover:bg-[#1e293b]/90 transition"
          >
            <Navigation className="h-3.5 w-3.5 text-[#ffd166]" />
            <span className="max-w-[170px] truncate">
              {snapshot.nextLandmarkLabel}
              {snapshot.distanceMeters > 0 ? ` · ${snapshot.distanceMeters} m` : ''}
            </span>
            <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[9.5px] font-extrabold">
              {doneCount}/{totalStops}
            </span>
          </button>
        )}

        {snapshot.phase === 'museum' && (
          <div className="pointer-events-auto mt-1 flex items-center gap-2">
            <button
              type="button"
              onClick={onExitMuseum}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0f172a]/85 px-3.5 py-1 text-[11.5px] font-extrabold text-white shadow-lg backdrop-blur-md border border-white/20 hover:bg-[#1e293b]"
            >
              <DoorOpen className="h-3.5 w-3.5 text-[#a78bfa]" />
              Exit museum
            </button>
            <button
              type="button"
              onClick={() => onCycleFrame(-1)}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/30"
              title="Previous frame"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onCycleFrame(1)}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/30"
              title="Next frame"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Top-Right Music Button */}
      <button
        type="button"
        onClick={onToggleMusic}
        className="pointer-events-auto absolute right-3 top-3 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-[#0f172a]/65 text-white backdrop-blur-md border border-white/20 shadow-md transition hover:scale-105 hover:bg-[#0f172a]/85"
        title={config.musicEnabled ? 'Mute music' : 'Play music'}
      >
        {config.musicEnabled ? (
          <Music className="h-4 w-4 text-[#ffe599]" />
        ) : (
          <VolumeX className="h-4 w-4 text-white/70" />
        )}
      </button>

      {/* COVER SCREEN OVERLAY */}
      {snapshot.phase === 'cover' && (
        <div className="pointer-events-auto absolute inset-x-0 bottom-0 z-20 flex flex-col items-center bg-gradient-to-t from-[#071022]/85 via-[#071022]/40 to-transparent px-5 pb-6 pt-16 text-center">
          <p
            className={`font-festive text-white text-shadow-scene ${
              isPhone ? 'text-2xl' : 'text-3xl sm:text-4xl'
            }`}
          >
            {tagline}
          </p>
          <p className="mt-2 max-w-md text-[11.5px] leading-snug font-medium text-white/85 text-shadow-scene">
            {config.coverSubnote}
          </p>
          <button
            type="button"
            onClick={onStartGift}
            className="btn-gold-shimmer mt-4 inline-flex items-center gap-2 rounded-full px-7 py-2.5 text-[14px] font-extrabold text-[#3c2405] transition hover:scale-105 active:scale-95 cursor-pointer"
          >
            <Gift className="h-4 w-4" />
            {config.coverButtonText}
          </button>
        </div>
      )}

      {/* EXPLORE & MUSEUM CONTROLS */}
      {(snapshot.phase === 'explore' || snapshot.phase === 'museum') && (
        <>
          {/* Left Zoom +/- */}
          <div className="pointer-events-auto absolute left-3 top-24 z-20 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => onZoom(-1.2)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#1e293b] shadow-md transition hover:scale-105"
              title="Zoom in"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onZoom(1.2)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#1e293b] shadow-md transition hover:scale-105"
              title="Zoom out"
            >
              <Minus className="h-4 w-4" />
            </button>
          </div>

          {/* Bottom-Left Virtual Joystick */}
          <div
            ref={joyBaseRef}
            onPointerDown={handleJoyStart}
            onPointerMove={handleJoyMove}
            onPointerUp={handleJoyEnd}
            onPointerCancel={handleJoyEnd}
            className="pointer-events-auto absolute bottom-4 left-4 z-20 flex h-20 w-20 touch-none items-center justify-center rounded-full border border-white/35 bg-white/15 backdrop-blur-md shadow-inner cursor-grab active:cursor-grabbing"
            title="Drag to walk (or use WASD / Arrow keys)"
          >
            <div
              className="h-9 w-9 rounded-full bg-white/85 shadow-md transition-transform duration-75"
              style={{
                transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
              }}
            />
          </div>

          {/* Right Action Dock */}
          <div
            className={`pointer-events-auto absolute z-20 flex -translate-y-1/2 flex-col gap-1.5 ${
              isPhone ? 'right-2 top-[52%]' : 'right-3 top-1/2 gap-2'
            }`}
          >
            {[
              {
                label: 'Letter',
                bg: 'bg-[#e63946]',
                icon: <Mail className="h-4 w-4" />,
                onClick: onOpenLetter,
              },
              {
                label: 'Photo',
                bg: 'bg-[#2b6cb0]',
                icon: <Camera className="h-4 w-4" />,
                onClick: onPhoto,
              },
              {
                label: 'Crackers',
                bg: 'bg-[#f97316]',
                icon: <Sparkles className="h-4 w-4" />,
                onClick: onFireworks,
              },
              {
                label: snapshot.isJogging ? 'Jog 2×' : 'Walk',
                bg: snapshot.isJogging ? 'bg-[#0f172a]' : 'bg-[#334155]',
                icon: <Zap className="h-4 w-4" />,
                onClick: onToggleJog,
              },
              {
                label: 'Hug',
                bg: 'bg-[#ec4899]',
                icon: <Heart className="h-4 w-4 fill-current" />,
                onClick: onHug,
              },
              {
                label: 'Kiss',
                bg: 'bg-gradient-to-br from-[#ff4d94] to-[#be123c]',
                icon: <span className="text-[13px] leading-none">💋</span>,
                onClick: onKiss,
              },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={btn.onClick}
                className={`group flex flex-col items-center justify-center rounded-full text-white shadow-lg ring-2 ring-white/40 transition hover:scale-110 active:scale-95 cursor-pointer ${
                  isPhone ? 'h-10 w-10' : 'h-12 w-12'
                } ${btn.bg}`}
                title={btn.label}
              >
                {btn.icon}
                <span className="mt-0.5 text-[7px] font-extrabold leading-none tracking-tight">
                  {btn.label}
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {/* Cinematic Story Subtitle */}
      {(activeCap || snapshot.subtitle) && snapshot.phase !== 'cover' && (
        <div
          className={`pointer-events-none absolute inset-x-0 z-20 flex justify-center ${
            isPhone ? 'bottom-28 px-4' : 'bottom-5 px-24'
          }`}
        >
          <div
            className={`font-festive rounded-2xl bg-black/35 px-4 py-1.5 text-center text-white text-shadow-scene backdrop-blur-[2px] ${
              isPhone ? 'text-sm leading-snug max-w-[260px]' : 'text-lg sm:text-2xl'
            }`}
          >
            {activeCap || snapshot.subtitle}
          </div>
        </div>
      )}
    </div>
  );
}
