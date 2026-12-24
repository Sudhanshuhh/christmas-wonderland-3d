export type ThemePresetId = 'aurora' | 'cozy' | 'rosegold' | 'emerald';

export type ScenePhase =
  | 'cover'
  | 'intro'
  | 'explore'
  | 'museum'
  | 'letter';

export type EditorSectionId =
  | 'who'
  | 'cover'
  | 'walk'
  | 'museum'
  | 'letter'
  | 'music'
  | 'photos'
  | 'theme';

export type LandmarkId =
  | 'santa'
  | 'photo'
  | 'fireworks'
  | 'kiss'
  | 'lanterns'
  | 'museum'
  | 'carousel'
  | 'letter';

export interface WalkLines {
  opening: string;
  handInHand: string;
  throughTown: string;
  inSnow: string;
  beforePalace: string;
  penguins: string;
  atPalace: string;
  atCarousel: string;
}

export interface PhotoItem {
  id: string;
  dataUrl: string;
  name: string;
}

export interface GiftConfig {
  theirName: string;
  yourName: string;
  theirOutfitColor: string;
  yourOutfitColor: string;

  coverTitle: string;
  coverTagline: string;
  coverSubnote: string;
  coverButtonText: string;
  countdownEnabled: boolean;
  countdownDate: string; // ISO date-time string

  walkLines: WalkLines;

  frameCaptions: string[]; // length 13
  photos: PhotoItem[]; // up to 13

  letterHeading: string;
  letterBody: string;
  letterSignOff: string;
  hugButtonLabel: string;
  hugSentMessage: string;
  kissHeading: string;
  kissMessage: string;
  footerCredit: string;

  polaroidCaption: string;

  musicEnabled: boolean;
  sfxEnabled: boolean;
  customMusicDataUrl: string | null;
  customMusicName: string | null;

  themePreset: ThemePresetId;
  snowIntensity: number; // 0.3 to 1.8
  autoWalk: boolean;
}

export interface ThemePalette {
  id: ThemePresetId;
  label: string;
  swatch: string;
  skyTop: number;
  skyMid: number;
  skyBottom: number;
  fogColor: number;
  auroraA: string;
  auroraB: string;
  auroraC: string;
  accentHex: string;
  snowTint: number;
}

export interface SceneSnapshot {
  phase: ScenePhase;
  subtitle: string;
  visitedLandmarks: LandmarkId[];
  nextLandmark: LandmarkId | null;
  nextLandmarkLabel: string;
  distanceMeters: number;
  isJogging: boolean;
  activeFrameIndex: number | null;
  museumOpen: boolean;
  hugSent: boolean;
}

export interface LandmarkInfo {
  id: LandmarkId;
  label: string;
  shortLabel: string;
  x: number;
  z: number;
  color: number;
  ringColor: string;
}
