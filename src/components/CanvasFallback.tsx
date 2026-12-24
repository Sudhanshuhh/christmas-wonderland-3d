import { useEffect, useRef } from 'react';
import { THEME_PRESETS, applyTokens } from '../config/defaults';
import type { GiftConfig, ScenePhase } from '../types';

interface CanvasFallbackProps {
  config: GiftConfig;
  phase: ScenePhase;
  activeFrameIndex: number | null;
}

/**
 * Rich animated 2D Canvas fallback displayed only if WebGL is unavailable.
 */
export function CanvasFallback({
  config,
  phase,
  activeFrameIndex,
}: CanvasFallbackProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = THEME_PRESETS[config.themePreset];
    const flakes = Array.from({ length: 130 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 2.8 + 0.7,
      s: Math.random() * 0.16 + 0.05,
    }));
    const stars = Array.from({ length: 55 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.56,
      r: Math.random() * 1.6 + 0.6,
      p: Math.random() * Math.PI * 2,
    }));
    const smokes: Array<{ x: number; y: number; r: number; a: number }> = [];
    let lastSmoke = 0;

    let raf = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const t = now * 0.001;
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(300, Math.round(rect.width));
      const h = Math.max(200, Math.round(rect.height));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      // Sky gradient
      const top = `#${palette.skyTop.toString(16).padStart(6, '0')}`;
      const mid = `#${palette.skyMid.toString(16).padStart(6, '0')}`;
      const bot = `#${palette.skyBottom.toString(16).padStart(6, '0')}`;
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, top);
      g.addColorStop(0.55, mid);
      g.addColorStop(1, bot);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Twinkling stars
      stars.forEach((s) => {
        const tw = 0.45 + 0.55 * Math.sin(t * 2.4 + s.p);
        ctx.fillStyle = `rgba(255,248,220,${tw})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Flowing aurora ribbons
      ctx.save();
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = palette.auroraA;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.34);
      ctx.bezierCurveTo(
        w * 0.3,
        h * (0.16 + Math.sin(t * 0.6) * 0.05),
        w * 0.7,
        h * (0.42 + Math.cos(t * 0.5) * 0.05),
        w,
        h * 0.28
      );
      ctx.lineTo(w, h * 0.46);
      ctx.bezierCurveTo(w * 0.65, h * 0.52, w * 0.35, h * 0.3, 0, h * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Distant mountain silhouettes
      ctx.fillStyle = 'rgba(20,34,62,0.75)';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.74);
      ctx.lineTo(w * 0.14, h * 0.52);
      ctx.lineTo(w * 0.32, h * 0.68);
      ctx.lineTo(w * 0.52, h * 0.48);
      ctx.lineTo(w * 0.72, h * 0.66);
      ctx.lineTo(w * 0.88, h * 0.5);
      ctx.lineTo(w, h * 0.72);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Ground snow
      ctx.fillStyle = '#e7effa';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.72);
      ctx.quadraticCurveTo(w * 0.5, h * 0.64, w, h * 0.72);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Cozy cabin + rising smoke
      const cabX = w * 0.18;
      const cabY = h * 0.7;
      ctx.fillStyle = '#6c422a';
      ctx.fillRect(cabX - 24, cabY - 26, 48, 30);
      ctx.fillStyle = '#b9314f';
      ctx.beginPath();
      ctx.moveTo(cabX - 30, cabY - 26);
      ctx.lineTo(cabX, cabY - 48);
      ctx.lineTo(cabX + 30, cabY - 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe278';
      ctx.fillRect(cabX - 16, cabY - 18, 12, 12);
      ctx.fillRect(cabX + 6, cabY - 18, 12, 12);
      if (t - lastSmoke > 0.35) {
        lastSmoke = t;
        smokes.push({ x: cabX + 12, y: cabY - 44, r: 4, a: 0.55 });
      }
      for (let i = smokes.length - 1; i >= 0; i--) {
        const sm = smokes[i];
        sm.y -= dt * 18;
        sm.x += Math.sin(t + i) * dt * 8;
        sm.r += dt * 7;
        sm.a -= dt * 0.18;
        if (sm.a <= 0) {
          smokes.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(240,245,255,${sm.a})`;
        ctx.beginPath();
        ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pine trees with twinkling lights
      const treePositions = [0.1, 0.28, 0.74, 0.88];
      treePositions.forEach((px, idx) => {
        const tx = w * px;
        const ty = h * 0.72;
        const th = h * (idx % 2 === 0 ? 0.32 : 0.26);
        ctx.fillStyle = '#145335';
        ctx.beginPath();
        ctx.moveTo(tx, ty - th);
        ctx.lineTo(tx - th * 0.36, ty);
        ctx.lineTo(tx + th * 0.36, ty);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = `rgba(255,220,115,${0.65 + 0.35 * Math.sin(t * 4 + idx)})`;
        ctx.beginPath();
        ctx.arc(tx, ty - th, 5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Center candy-cane arch & gift box on cover
      if (phase === 'cover') {
        const cx = w / 2;
        const cy = h * 0.71;
        const r = Math.min(w, h) * 0.24;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#fff5f0';
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI, 0);
        ctx.stroke();
        ctx.strokeStyle = '#d92638';
        ctx.setLineDash([12, 12]);
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI, 0);
        ctx.stroke();
        ctx.restore();

        for (let i = 1; i <= 9; i++) {
          const a = Math.PI + (i / 10) * Math.PI;
          const lx = cx + Math.cos(a) * r;
          const ly = cy + Math.sin(a) * r;
          ctx.fillStyle =
            Math.sin(t * 4 + i) > 0 ? '#ffe599' : '#ffffff';
          ctx.beginPath();
          ctx.arc(lx, ly, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }

        const gw = 56;
        const gh = 48;
        ctx.fillStyle = '#d92638';
        ctx.fillRect(cx - gw / 2 + 22, cy - gh, gw, gh);
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(cx - 5 + 22, cy - gh, 10, gh);
        ctx.fillRect(cx - gw / 2 + 22, cy - gh / 2 - 5, gw, 10);
      }

      // Snowfall
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      flakes.forEach((f) => {
        f.y = (f.y + f.s * config.snowIntensity * dt) % 1;
        f.x = (f.x + Math.sin(t + f.r * 3) * 0.012 * dt + 1) % 1;
        ctx.beginPath();
        ctx.arc(f.x * w, f.y * h, f.r, 0, Math.PI * 2);
        ctx.fill();
      });

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [config.themePreset, config.snowIntensity, phase]);

  const activePhoto =
    activeFrameIndex !== null ? config.photos[activeFrameIndex] : null;
  const activeCaption =
    activeFrameIndex !== null
      ? applyTokens(
          config.frameCaptions[activeFrameIndex] || `Memory ${activeFrameIndex + 1}`,
          config.theirName,
          config.yourName
        )
      : '';

  return (
    <div className="relative h-full w-full overflow-hidden">
      <canvas ref={canvasRef} className="block h-full w-full" />
      <div className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/45 px-2 py-0.5 text-[9px] font-bold text-white/80 backdrop-blur-sm">
        2D preview (WebGL unavailable here)
      </div>
      {phase === 'museum' && (
        <div className="pointer-events-none absolute inset-x-12 top-28 bottom-40 flex items-center justify-center">
          <div className="flex max-w-[230px] flex-col items-center rounded-2xl border-2 border-[#f2c14e] bg-[#141830]/92 p-3.5 text-center shadow-2xl">
            {activePhoto?.dataUrl ? (
              <img
                src={activePhoto.dataUrl}
                alt={activeCaption}
                className="mx-auto max-h-36 rounded-lg object-cover"
              />
            ) : (
              <div className="mx-auto flex h-28 w-40 items-center justify-center rounded-lg bg-[#232b52] px-2 text-xs font-bold text-[#ffe599]">
                Museum of Us ({config.photos.filter((p) => p.dataUrl).length}/13)
              </div>
            )}
            <p className="mt-2 font-letter text-xs leading-snug text-[#fff8eb]">
              {activeCaption || 'Upload photos in the editor to fill the 13 frames'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
