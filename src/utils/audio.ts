// Procedural Web Audio API music box soundtrack + festive SFX + custom audio support

const NOTE_FREQ: Record<string, number> = {
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  F3: 174.61,
  C3: 130.81,
};

// Gentle festive music-box arrangement inspired by classic winter chimes (beats in 0.42s units)
const MELODY: Array<[string | null, number, string | null]> = [
  // Phrase 1
  ['E5', 1, 'C4'],
  ['E5', 1, null],
  ['E5', 2, 'G3'],
  ['E5', 1, 'C4'],
  ['E5', 1, null],
  ['E5', 2, 'G3'],
  ['E5', 1, 'C4'],
  ['G5', 1, null],
  ['C5', 1.5, 'E4'],
  ['D5', 0.5, null],
  ['E5', 4, 'C4'],
  // Phrase 2
  ['F5', 1, 'F3'],
  ['F5', 1, null],
  ['F5', 1.5, 'A3'],
  ['F5', 0.5, null],
  ['F5', 1, 'C4'],
  ['E5', 1, null],
  ['E5', 1, 'G3'],
  ['E5', 0.5, null],
  ['E5', 0.5, null],
  ['E5', 1, 'G3'],
  ['D5', 1, null],
  ['D5', 1, 'B3'],
  ['E5', 1, null],
  ['D5', 2, 'G3'],
  ['G5', 2, 'B3'],
  // Phrase 3 (soft music-box reprise)
  ['E5', 1, 'C4'],
  ['E5', 1, null],
  ['E5', 2, 'G3'],
  ['E5', 1, 'C4'],
  ['E5', 1, null],
  ['E5', 2, 'G3'],
  ['E5', 1, 'C4'],
  ['G5', 1, null],
  ['C5', 1.5, 'E4'],
  ['D5', 0.5, null],
  ['E5', 4, 'C4'],
  // Phrase 4 resolution
  ['F5', 1, 'F3'],
  ['F5', 1, null],
  ['F5', 1.5, 'A3'],
  ['F5', 0.5, null],
  ['F5', 1, 'C4'],
  ['E5', 1, null],
  ['E5', 1, 'G3'],
  ['E5', 0.5, null],
  ['E5', 0.5, null],
  ['G5', 1, 'G3'],
  ['G5', 1, null],
  ['F5', 1, 'F3'],
  ['D5', 1, 'G3'],
  ['C5', 3.5, 'C4'],
  [null, 0.5, null],
];

const DEFAULT_TRACK_URL = '/default-track.mp3';

class WonderlandAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private defaultAudio: HTMLAudioElement | null = null;
  private defaultAudioFailed = false;
  private customAudio: HTMLAudioElement | null = null;
  private customSrcUrl: string | null = null;
  private musicTimer: number | null = null;
  private isPlaying = false;
  private musicEnabled = true;
  private sfxEnabled = true;
  private stepIdx = 0;
  private unlockCleanup: (() => void) | null = null;

  private getDefaultAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined' || this.defaultAudioFailed) {
      return null;
    }
    if (!this.defaultAudio) {
      const audio = new Audio(DEFAULT_TRACK_URL);
      audio.loop = true;
      audio.volume = 0.55;
      audio.preload = 'auto';
      audio.addEventListener('error', () => {
        this.defaultAudioFailed = true;
        if (this.isPlaying && this.musicEnabled && !this.customAudio) {
          this.ensureCtx();
          if (this.musicTimer === null) {
            this.scheduleNextNote();
          }
        }
      });
      this.defaultAudio = audio;
    }
    return this.defaultAudio;
  }

  private getActiveTrack(): HTMLAudioElement | null {
    return this.customAudio ?? this.getDefaultAudio();
  }

  private clearUnlockListeners() {
    if (this.unlockCleanup) {
      this.unlockCleanup();
      this.unlockCleanup = null;
    }
  }

  private attachUnlockListeners(track: HTMLAudioElement) {
    if (typeof window === 'undefined') return;
    this.clearUnlockListeners();
    const retry = () => {
      this.clearUnlockListeners();
      if (!this.isPlaying || !this.musicEnabled) return;
      if (this.getActiveTrack() !== track) return;
      track.play().catch(() => {});
    };
    window.addEventListener('pointerdown', retry, { once: true, passive: true });
    window.addEventListener('keydown', retry, { once: true, passive: true });
    this.unlockCleanup = () => {
      window.removeEventListener('pointerdown', retry);
      window.removeEventListener('keydown', retry);
    };
  }

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.28;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setEnabled(music: boolean, sfx: boolean) {
    this.musicEnabled = music;
    this.sfxEnabled = sfx;
    if (!music) {
      this.stopMusic();
    } else if (this.isPlaying) {
      this.startMusic();
    }
  }

  public setCustomMusic(dataUrl: string | null) {
    if (this.customSrcUrl === dataUrl) return;
    this.customSrcUrl = dataUrl;
    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio = null;
    }
    if (this.defaultAudio) {
      this.defaultAudio.pause();
    }
    this.clearUnlockListeners();
    if (dataUrl) {
      const audio = new Audio(dataUrl);
      audio.loop = true;
      audio.volume = 0.55;
      this.customAudio = audio;
    }
    if (this.isPlaying && this.musicEnabled) {
      this.stopMusic();
      this.startMusic();
    }
  }

  public startMusic() {
    this.isPlaying = true;
    if (!this.musicEnabled) return;

    const track = this.getActiveTrack();
    if (track) {
      this.clearMusicBoxTimer();
      if (track === this.customAudio && this.defaultAudio) {
        this.defaultAudio.pause();
      } else if (track === this.defaultAudio && this.customAudio) {
        this.customAudio.pause();
      }
      const playPromise = track.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise
          .then(() => {
            this.clearUnlockListeners();
          })
          .catch((err: unknown) => {
            const name =
              err && typeof err === 'object' && 'name' in err
                ? String((err as { name: unknown }).name)
                : '';
            if (name === 'NotAllowedError' || name === 'AbortError') {
              // Autoplay blocked or interrupted — wait for next user gesture
              this.attachUnlockListeners(track);
            } else if (track === this.defaultAudio) {
              // File failed to load/decode — fall back to procedural music-box synth
              this.defaultAudioFailed = true;
              if (this.isPlaying && this.musicEnabled && !this.customAudio) {
                this.ensureCtx();
                if (this.musicTimer === null) {
                  this.scheduleNextNote();
                }
              }
            }
          });
      }
      return;
    }

    this.ensureCtx();
    if (this.musicTimer !== null) return;
    this.scheduleNextNote();
  }

  public stopMusic() {
    this.clearUnlockListeners();
    this.clearMusicBoxTimer();
    if (this.customAudio) {
      this.customAudio.pause();
    }
    if (this.defaultAudio) {
      this.defaultAudio.pause();
    }
  }

  private clearMusicBoxTimer() {
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private scheduleNextNote() {
    if (!this.isPlaying || !this.musicEnabled || this.getActiveTrack()) return;
    const ctx = this.ensureCtx();
    const [note, beats, bass] = MELODY[this.stepIdx % MELODY.length];
    this.stepIdx = (this.stepIdx + 1) % MELODY.length;

    const beatMs = 420;
    const durSec = (beats * beatMs) / 1000;

    if (ctx && this.masterGain) {
      const now = ctx.currentTime;
      if (note && NOTE_FREQ[note]) {
        this.playChime(ctx, this.masterGain, NOTE_FREQ[note], now, durSec * 1.35, 0.22);
      }
      if (bass && NOTE_FREQ[bass]) {
        this.playPad(ctx, this.masterGain, NOTE_FREQ[bass], now, Math.max(durSec * 1.8, 0.9), 0.11);
      }
    }

    this.musicTimer = window.setTimeout(() => this.scheduleNextNote(), beats * beatMs);
  }

  private playChime(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    startTime: number,
    dur: number,
    vol: number
  ) {
    const osc = ctx.createOscillator();
    const over = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    over.type = 'triangle';
    over.frequency.setValueAtTime(freq * 2, startTime);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(vol * 0.25, startTime);
    overGain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur * 0.55);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc.connect(gain);
    over.connect(overGain);
    overGain.connect(gain);
    gain.connect(dest);

    osc.start(startTime);
    over.start(startTime);
    osc.stop(startTime + dur + 0.05);
    over.stop(startTime + dur + 0.05);
  }

  private playPad(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    startTime: number,
    dur: number,
    vol: number
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.05);
  }

  /** Plays a cheerful Santa arrival sparkle + optional browser speech "Ho ho ho! Merry Christmas!" */
  public playSantaGreeting(withVoice = false) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (ctx && this.masterGain) {
      const now = ctx.currentTime;
      const bellNotes = [1046.5, 1318.5, 1567.98, 2093.0];
      bellNotes.forEach((f, i) => {
        this.playChime(ctx, this.masterGain!, f, now + i * 0.08, 0.7, 0.18);
      });
    }
    if (withVoice && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance('Ho ho ho! Merry Christmas!');
        utt.rate = 0.92;
        utt.pitch = 0.78;
        utt.volume = 0.55;
        window.speechSynthesis.speak(utt);
      } catch {
        // Ignore if unavailable
      }
    }
  }

  /** Plays a gentle firework launch & crackle burst */
  public playFirework() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    // Soft pop noise burst
    const bufferSize = Math.floor(ctx.sampleRate * 0.45);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2.2);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900 + Math.random() * 600, now);
    filter.Q.setValueAtTime(0.8, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);

    // Sparkle tail
    [1318.5, 1760, 2349].forEach((freq, i) => {
      this.playChime(ctx, this.masterGain!, freq, now + 0.05 + i * 0.06, 0.5, 0.09);
    });
  }

  /** Plays camera shutter click for the Polaroid photo booth */
  public playShutter() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.08);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    noise.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
    this.playChime(ctx, this.masterGain, 1568, now + 0.04, 0.25, 0.14);
  }

  /** Plays warm sparkle chime when sending a Christmas hug */
  public playHugChime() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.playChime(ctx, this.masterGain!, f, now + i * 0.07, 1.1, 0.2);
    });
  }

  /** Plays romantic soft ascending harp chime + tiny kiss pop sound */
  public playKissChime() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const notes = [587.33, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((f, i) => {
      this.playChime(ctx, this.masterGain!, f, now + i * 0.09, 1.4, 0.19);
    });
  }

  /** Plays gentle arrival chime at a landmark circle */
  public playDiscover() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    this.playChime(ctx, this.masterGain, 783.99, now, 0.5, 0.16);
    this.playChime(ctx, this.masterGain, 1046.5, now + 0.1, 0.7, 0.18);
  }
}

export const wonderlandAudio = new WonderlandAudio();
