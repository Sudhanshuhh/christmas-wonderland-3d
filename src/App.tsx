import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Maximize2,
  Settings2,
  Share2,
  Sparkles,
} from 'lucide-react';
import { CanvasFallback } from './components/CanvasFallback';
import { EditorSidebar } from './components/EditorSidebar';
import { KissModal } from './components/KissModal';
import { LetterModal } from './components/LetterModal';
import { PolaroidModal } from './components/PolaroidModal';
import { PreviewFrame } from './components/PreviewFrame';
import { SceneHUD } from './components/SceneHUD';
import { ShareModal } from './components/ShareModal';
import { DEFAULT_CONFIG } from './config/defaults';
import { WonderlandEngine } from './scene/WonderlandEngine';
import type { EditorSectionId, GiftConfig, SceneSnapshot } from './types';
import { wonderlandAudio } from './utils/audio';
import { buildPolaroidPng } from './utils/image';
import {
  clearSavedConfig,
  fetchGiftBySlug,
  getGiftSlugFromPath,
  loadSavedConfig,
  saveConfig,
} from './utils/share';

const INITIAL_SNAPSHOT: SceneSnapshot = {
  phase: 'cover',
  subtitle: '',
  visitedLandmarks: [],
  nextLandmark: 'santa',
  nextLandmarkLabel: "Santa's Landing",
  distanceMeters: 12,
  isJogging: false,
  activeFrameIndex: null,
  museumOpen: false,
  hugSent: false,
};

export function App() {
  const [config, setConfig] = useState<GiftConfig>(() => loadSavedConfig());
  const [giftMode, setGiftMode] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    if (getGiftSlugFromPath()) return params.get('mode') !== 'editor';
    return params.get('mode') === 'gift';
  });
  // Only show a "Back to editor" pill when the creator clicked Preview inside the studio.
  // Recipients opening a gifted link (/g/... or ?mode=gift) never see any Customize button.
  const [creatorPreview, setCreatorPreview] = useState<boolean>(false);
  const [loadingRemoteGift, setLoadingRemoteGift] = useState<boolean>(() =>
    Boolean(getGiftSlugFromPath())
  );
  const [remoteGiftMissing, setRemoteGiftMissing] = useState(false);
  const [device, setDevice] = useState<'desktop' | 'phone'>('desktop');
  const [openSection, setOpenSection] = useState<EditorSectionId | null>('who');
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'full'>('saved');

  const [snapshot, setSnapshot] = useState<SceneSnapshot>(INITIAL_SNAPSHOT);
  const [letterOpen, setLetterOpen] = useState(false);
  const [kissOpen, setKissOpen] = useState(false);
  const [kissStormKey, setKissStormKey] = useState(1);
  const [shareOpen, setShareOpen] = useState(false);
  const [polaroidUrl, setPolaroidUrl] = useState<string | null>(null);
  const [flashActive, setFlashActive] = useState(false);
  const [heartBurstId, setHeartBurstId] = useState(0);

  const [webglFailed, setWebglFailed] = useState(false);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<WonderlandEngine | null>(null);
  const latestConfigRef = useRef(config);
  latestConfigRef.current = config;

  // Initialize Three.js engine once (gracefully falling back to 2D canvas if WebGL is unavailable)
  useEffect(() => {
    if (!canvasHostRef.current) return;
    let engine: WonderlandEngine | null = null;
    try {
      engine = new WonderlandEngine(canvasHostRef.current, latestConfigRef.current, {
        onSnapshot: (snap) => setSnapshot(snap),
        onOpenLetter: () => setLetterOpen(true),
        onPhotoCaptured: async (sceneDataUrl) => {
          const cfg = latestConfigRef.current;
          const card = await buildPolaroidPng(
            sceneDataUrl,
            cfg.theirName || 'You',
            cfg.yourName || 'Me',
            cfg.polaroidCaption || 'Into an Instant Christmas'
          );
          setPolaroidUrl(card);
        },
        onHugBurst: () => setHeartBurstId((n) => n + 1),
        onKissStart: () => setHeartBurstId((n) => n + 1),
        onKissComplete: () => {
          setKissStormKey((n) => n + 1);
          setKissOpen(true);
        },
        onFlash: () => {
          setFlashActive(true);
          window.setTimeout(() => setFlashActive(false), 680);
        },
      });
      engineRef.current = engine;
      const startParam = new URLSearchParams(window.location.search).get('start');
      if (startParam === 'walk') engine.jumpToSection('walk');
      else if (startParam === 'museum') engine.jumpToSection('museum');
      else if (startParam === 'letter') engine.jumpToSection('letter');
      else if (startParam === 'kiss') engine.triggerKissSequence();
    } catch (err) {
      console.warn('WebGL unavailable, using 2D festive fallback:', err);
      setWebglFailed(true);
    }
    return () => {
      wonderlandAudio.stopMusic();
      engine?.dispose();
      engineRef.current = null;
    };
  }, []);

  // Load published gift from Netlify Blobs when opened via /g/:slug
  useEffect(() => {
    const slug = getGiftSlugFromPath();
    if (!slug) return;
    let active = true;
    fetchGiftBySlug(slug)
      .then((res) => {
        if (!active) return;
        if (!res) {
          setRemoteGiftMissing(true);
          return;
        }
        setConfig(res.config);
        engineRef.current?.updateConfig(res.config);
        const params = new URLSearchParams(window.location.search);
        const modeParam = params.get('mode');
        setGiftMode(modeParam ? modeParam !== 'editor' : res.mode !== 'editor');
        setCreatorPreview(false);
        const startScene = params.get('start') || res.start;
        if (startScene === 'walk') engineRef.current?.jumpToSection('walk');
        else if (startScene === 'museum') engineRef.current?.jumpToSection('museum');
        else if (startScene === 'letter') engineRef.current?.jumpToSection('letter');
        else if (startScene === 'kiss') engineRef.current?.triggerKissSequence();
      })
      .catch(() => {
        if (active) setRemoteGiftMissing(true);
      })
      .finally(() => {
        if (active) setLoadingRemoteGift(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Push config updates live into 3D scene & persist to localStorage
  useEffect(() => {
    engineRef.current?.updateConfig(config);
    setSaveState('saving');
    const id = window.setTimeout(() => {
      const res = saveConfig(config);
      setSaveState(res.ok ? 'saved' : 'full');
    }, 350);
    return () => window.clearTimeout(id);
  }, [config]);

  const handleToggleSection = useCallback((id: EditorSectionId) => {
    setOpenSection((prev) => {
      const next = prev === id ? null : id;
      if (engineRef.current) {
        if (next === 'cover') engineRef.current.jumpToSection('cover');
        if (next === 'walk') engineRef.current.jumpToSection('walk');
        if (next === 'museum') engineRef.current.jumpToSection('museum');
        if (next === 'letter') engineRef.current.jumpToSection('letter');
      } else {
        if (next === 'cover') setSnapshot((s) => ({ ...s, phase: 'cover', subtitle: '' }));
        if (next === 'walk') setSnapshot((s) => ({ ...s, phase: 'explore', subtitle: config.walkLines.opening }));
        if (next === 'museum') setSnapshot((s) => ({ ...s, phase: 'museum', museumOpen: true, subtitle: config.walkLines.atPalace }));
        if (next === 'letter') setLetterOpen(true);
      }
      return next;
    });
  }, [config.walkLines.opening, config.walkLines.atPalace]);

  const handleToggleMusic = useCallback(() => {
    setConfig((prev) => {
      const nextMusic = !prev.musicEnabled;
      wonderlandAudio.setEnabled(nextMusic, prev.sfxEnabled);
      if (nextMusic) wonderlandAudio.startMusic();
      else wonderlandAudio.stopMusic();
      return { ...prev, musicEnabled: nextMusic };
    });
  }, []);

  const handleReset = useCallback(() => {
    clearSavedConfig();
    const fresh: GiftConfig = {
      ...DEFAULT_CONFIG,
      walkLines: { ...DEFAULT_CONFIG.walkLines },
      frameCaptions: [...DEFAULT_CONFIG.frameCaptions],
      photos: [],
    };
    setConfig(fresh);
    if (engineRef.current) engineRef.current.replay();
    else setSnapshot(INITIAL_SNAPSHOT);
  }, []);

  const sceneContent = (
    <div className="relative h-full w-full bg-[#091229]">
      {webglFailed ? (
        <CanvasFallback
          config={config}
          phase={snapshot.phase}
          activeFrameIndex={snapshot.activeFrameIndex}
        />
      ) : (
        <div ref={canvasHostRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
      )}
      <SceneHUD
        config={config}
        snapshot={snapshot}
        isPhone={!giftMode && device === 'phone'}
        flashActive={flashActive}
        heartBurstId={heartBurstId}
        onStartGift={() => {
          if (engineRef.current) {
            engineRef.current.startGiftExperience();
          } else {
            wonderlandAudio.startMusic();
            setSnapshot((s) => ({ ...s, phase: 'explore', subtitle: config.walkLines.opening }));
          }
        }}
        onToggleMusic={handleToggleMusic}
        onOpenLetter={() => setLetterOpen(true)}
        onPhoto={() => {
          if (engineRef.current) engineRef.current.triggerPhotoBooth();
          else {
            setFlashActive(true);
            window.setTimeout(() => setFlashActive(false), 680);
          }
        }}
        onFireworks={() => {
          if (engineRef.current) engineRef.current.launchFireworksBurst(3);
          else setHeartBurstId((n) => n + 1);
        }}
        onToggleJog={() => {
          if (engineRef.current) engineRef.current.toggleJog();
          else setSnapshot((s) => ({ ...s, isJogging: !s.isJogging }));
        }}
        onHug={() => {
          if (engineRef.current) engineRef.current.triggerHugBurst();
          else {
            wonderlandAudio.playHugChime();
            setHeartBurstId((n) => n + 1);
            setSnapshot((s) => ({ ...s, hugSent: true }));
          }
        }}
        onKiss={() => {
          if (engineRef.current) engineRef.current.triggerKissSequence();
          else {
            wonderlandAudio.playKissChime();
            setKissStormKey((n) => n + 1);
            setKissOpen(true);
          }
        }}
        onZoom={(d) => engineRef.current?.adjustZoom(d)}
        onJoystick={(x, y) => engineRef.current?.setJoystick(x, y)}
        onGoToNext={() => {
          if (snapshot.nextLandmark) {
            engineRef.current?.goToLandmark(snapshot.nextLandmark);
          } else {
            engineRef.current?.launchFireworksBurst(3);
          }
        }}
        onExitMuseum={() => {
          if (engineRef.current) engineRef.current.exitMuseum();
          else setSnapshot((s) => ({ ...s, phase: 'explore', museumOpen: false }));
        }}
        onCycleFrame={(delta) => {
          if (engineRef.current) engineRef.current.cycleMuseumFrame(delta);
          else
            setSnapshot((s) => ({
              ...s,
              activeFrameIndex: ((s.activeFrameIndex ?? 0) + delta + 13) % 13,
            }));
        }}
      />
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-[#faf6f0] text-[#2b221e]">
      {giftMode ? (
        <div className="relative h-screen w-screen overflow-hidden">
          {sceneContent}
          {creatorPreview && (
            <button
              type="button"
              onClick={() => {
                setGiftMode(false);
                setCreatorPreview(false);
              }}
              className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3.5 py-2 text-[12px] font-bold text-white backdrop-blur-md border border-white/20 hover:bg-black/80 cursor-pointer"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Back to editor
            </button>
          )}
        </div>
      ) : (
        <div className="flex h-screen flex-col overflow-hidden">
          {/* Top Studio Header Bar */}
          <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#e9e0d3] bg-[#fffdf9] px-4 sm:px-5 shadow-[0_1px_0_rgba(0,0,0,0.03)]">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#d92638] to-[#a81c45] text-white shadow-sm">
                <Sparkles className="h-4 w-4" />
              </span>
              <h1 className="font-festive truncate text-xl sm:text-2xl text-[#2e241f]">
                Christmas Wonderland 3D
              </h1>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[12px] font-bold text-[#3f7a53]">
                {saveState === 'saving' ? (
                  <>
                    <Cloud className="h-4 w-4 animate-pulse text-[#9c8c7c]" />
                    <span className="text-[#8a7c71]">Saving…</span>
                  </>
                ) : saveState === 'full' ? (
                  <span className="text-amber-700">Export JSON to save all photos</span>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-[#2f9e5b]" />
                    Saved
                  </>
                )}
              </span>

              <button
                type="button"
                onClick={() => {
                  setCreatorPreview(true);
                  setGiftMode(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd3c4] bg-white px-3.5 py-1.5 text-[12.5px] font-extrabold text-[#3c2f28] transition hover:bg-[#f6efe5] cursor-pointer"
                title="Preview full-screen recipient mode"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Preview</span>
              </button>

              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#2b221e] px-4 py-1.5 text-[12.5px] font-extrabold text-white shadow-sm transition hover:bg-[#44352e] cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share gift
              </button>
            </div>
          </header>

          {/* Split Studio Body */}
          <main className="flex flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
            <div className="order-2 w-full shrink-0 border-t border-[#e9e0d3] lg:order-1 lg:h-full lg:w-auto lg:overflow-hidden lg:border-t-0">
              <EditorSidebar
                config={config}
                openSection={openSection}
                onToggleSection={handleToggleSection}
                onChange={setConfig}
              />
            </div>

            <div className="order-1 flex shrink-0 lg:order-2 lg:flex-1 lg:overflow-y-auto">
              <PreviewFrame
                device={device}
                onDeviceChange={setDevice}
                onReplay={() => {
                  if (engineRef.current) engineRef.current.replay();
                  else setSnapshot(INITIAL_SNAPSHOT);
                }}
              >
                {sceneContent}
              </PreviewFrame>
            </div>
          </main>
        </div>
      )}

      {/* Loading remote /g/:slug gift */}
      {loadingRemoteGift && (
        <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#091229]/95 text-center text-white">
          <Sparkles className="h-10 w-10 animate-pulse text-[#ffd166]" />
          <p className="font-festive mt-3 text-2xl">Unwrapping your Christmas gift…</p>
        </div>
      )}

      {remoteGiftMissing && !loadingRemoteGift && (
        <div className="fixed top-4 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-amber-900/90 px-4 py-1.5 text-xs font-bold text-amber-100 shadow-lg">
          Gift link not found — showing the default Wonderland instead.
        </div>
      )}

      {/* Kiss Popup Modal with full-screen floating hearts */}
      {kissOpen && (
        <KissModal
          config={config}
          stormKey={kissStormKey}
          onKissAgain={() => {
            setKissOpen(false);
            if (engineRef.current) engineRef.current.triggerKissSequence();
            else {
              wonderlandAudio.playKissChime();
              setKissStormKey((n) => n + 1);
              window.setTimeout(() => setKissOpen(true), 250);
            }
          }}
          onClose={() => setKissOpen(false)}
        />
      )}

      {/* Letter Modal */}
      {letterOpen && (
        <LetterModal
          config={config}
          hugSent={snapshot.hugSent}
          onSendHug={() => {
            if (engineRef.current) engineRef.current.triggerHugBurst();
            else {
              wonderlandAudio.playHugChime();
              setHeartBurstId((n) => n + 1);
              setSnapshot((s) => ({ ...s, hugSent: true }));
            }
          }}
          onClose={() => setLetterOpen(false)}
        />
      )}

      {/* Polaroid Modal */}
      {polaroidUrl && (
        <PolaroidModal
          polaroidUrl={polaroidUrl}
          theirName={config.theirName}
          yourName={config.yourName}
          caption={config.polaroidCaption}
          onClose={() => setPolaroidUrl(null)}
        />
      )}

      {/* Share & Export Modal */}
      {shareOpen && (
        <ShareModal
          config={config}
          onImport={(next) => {
            setConfig(next);
            engineRef.current?.replay();
          }}
          onReset={handleReset}
          onOpenGiftMode={() => {
            setCreatorPreview(true);
            setGiftMode(true);
          }}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
