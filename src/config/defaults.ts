import type { GiftConfig, LandmarkInfo, ThemePalette, ThemePresetId } from '../types';

export const THEME_PRESETS: Record<ThemePresetId, ThemePalette> = {
  aurora: {
    id: 'aurora',
    label: 'Aurora Night',
    swatch: 'linear-gradient(135deg, #0b1633 0%, #1c6b6f 55%, #55e6c1 100%)',
    skyTop: 0x050b1d,
    skyMid: 0x0f2544,
    skyBottom: 0x1d4060,
    fogColor: 0x0f1f3a,
    auroraA: '#2df5b4',
    auroraB: '#48b8ff',
    auroraC: '#9b6bff',
    accentHex: '#f5b935',
    snowTint: 0xeef5ff,
  },
  cozy: {
    id: 'cozy',
    label: 'Cozy Crimson',
    swatch: 'linear-gradient(135deg, #1b0f21 0%, #6f2232 55%, #f2a65a 100%)',
    skyTop: 0x0f0816,
    skyMid: 0x2c142c,
    skyBottom: 0x512238,
    fogColor: 0x241326,
    auroraA: '#ff9a62',
    auroraB: '#ff5e84',
    auroraC: '#ffd166',
    accentHex: '#ff9f43',
    snowTint: 0xfff0ea,
  },
  rosegold: {
    id: 'rosegold',
    label: 'Rose Gold Snow',
    swatch: 'linear-gradient(135deg, #16152f 0%, #7c4b75 55%, #f4b6c2 100%)',
    skyTop: 0x0d0e24,
    skyMid: 0x292149,
    skyBottom: 0x563960,
    fogColor: 0x241c3d,
    auroraA: '#f8a5c2',
    auroraB: '#a29bfe',
    auroraC: '#ffeaa7',
    accentHex: '#f8a5c2',
    snowTint: 0xfff3f8,
  },
  emerald: {
    id: 'emerald',
    label: 'Classic Emerald',
    swatch: 'linear-gradient(135deg, #061a14 0%, #0d4b37 55%, #d9a441 100%)',
    skyTop: 0x04120e,
    skyMid: 0x0b2d23,
    skyBottom: 0x164a38,
    fogColor: 0x0c2820,
    auroraA: '#38ef7d',
    auroraB: '#11998e',
    auroraC: '#f7d794',
    accentHex: '#f3c44b',
    snowTint: 0xf1fff7,
  },
};

export const LANDMARKS: LandmarkInfo[] = [
  {
    id: 'santa',
    label: "Santa's Landing",
    shortLabel: 'Santa',
    x: -5.5,
    z: -4,
    color: 0xff4d6d,
    ringColor: '#ff4d6d',
  },
  {
    id: 'photo',
    label: 'Photo Booth',
    shortLabel: 'Photo',
    x: 5.5,
    z: -2,
    color: 0x4cc9f0,
    ringColor: '#4cc9f0',
  },
  {
    id: 'fireworks',
    label: 'Fireworks',
    shortLabel: 'Fireworks',
    x: 0,
    z: -15.5,
    color: 0xffb703,
    ringColor: '#ffb703',
  },
  {
    id: 'kiss',
    label: 'Mistletoe Kissing Spot',
    shortLabel: 'Kiss',
    x: -5.8,
    z: -9.8,
    color: 0xff4d94,
    ringColor: '#ff4d94',
  },
  {
    id: 'lanterns',
    label: 'Wish lanterns',
    shortLabel: 'Lanterns',
    x: -11.5,
    z: -12,
    color: 0xffc857,
    ringColor: '#ffc857',
  },
  {
    id: 'museum',
    label: 'Museum of Us',
    shortLabel: 'Museum',
    x: 0,
    z: -25.5,
    color: 0xa78bfa,
    ringColor: '#a78bfa',
  },
  {
    id: 'carousel',
    label: 'Festive Carousel',
    shortLabel: 'Carousel',
    x: 11.5,
    z: -12.5,
    color: 0xf472b6,
    ringColor: '#f472b6',
  },
  {
    id: 'letter',
    label: "Santa's Letter",
    shortLabel: 'Letter',
    x: 0,
    z: -9,
    color: 0xe63946,
    ringColor: '#e63946',
  },
];

function getNextChristmasISO(): string {
  const now = new Date();
  let year = now.getFullYear();
  const target = new Date(year, 11, 25, 0, 0, 0);
  if (now.getTime() > target.getTime()) {
    year += 1;
  }
  const mm = '12';
  const dd = '25';
  return `${year}-${mm}-${dd}T00:00`;
}

export const DEFAULT_FRAME_CAPTIONS: string[] = [
  'The day we met',
  'Our first date',
  'First trip together',
  'That silly selfie',
  'Sunset smiles',
  'Coffee & laughter',
  'Rainy day walk',
  'Festival of lights',
  'Holding hands',
  'Best friends forever',
  'Cozy winter nights',
  'Forever and always',
  'Merry Christmas, {NAME} & {SENDER_NAME}',
];

export const DEFAULT_CONFIG: GiftConfig = {
  theirName: 'Anshi',
  yourName: 'Sudhan',
  theirOutfitColor: '#67b8e8',
  yourOutfitColor: '#2d3345',

  coverTitle: 'Merry Christmas',
  coverTagline: 'A Christmas surprise for {NAME}',
  coverSubnote:
    'Turn your sound on and watch the story, or take control: walk them around, find the glowing circles and read the signboards.',
  coverButtonText: 'Open your gift',
  countdownEnabled: true,
  countdownDate: getNextChristmasISO(),

  walkLines: {
    opening: 'Once upon a snowy Christmas night...',
    handInHand: 'Hand in hand, through the falling snow',
    throughTown: 'Every light in town is twinkling for them',
    inSnow: 'Footprints in the snow, side by side',
    beforePalace: 'One more stop... something magical is coming',
    penguins: 'Even the penguins are dancing tonight',
    atPalace: 'The Ice Palace opens... the Museum of Us!',
    atCarousel: 'Round and round, like my heart for you',
  },

  frameCaptions: [...DEFAULT_FRAME_CAPTIONS],
  photos: [],

  letterHeading: 'Merry Christmas, {NAME}!',
  letterBody:
    'Every Christmas light reminds me of the way you light up my life.\n\nMay this season wrap you in warmth, laughter and all the love you give so freely. Here is to many more snowy walks together, hand in hand.\n\nMerry Christmas, my favourite person!',
  letterSignOff: 'With love, {SENDER_NAME}',
  hugButtonLabel: 'Send a Christmas hug',
  hugSentMessage: '{SENDER_NAME} will know you loved it. Merry Christmas!',
  kissHeading: 'Under the Mistletoe',
  kissMessage: 'At least we did it virtually',
  footerCredit: 'Made with love',

  polaroidCaption: 'Into an Instant Christmas',

  musicEnabled: true,
  sfxEnabled: true,
  customMusicDataUrl: null,
  customMusicName: null,

  themePreset: 'aurora',
  snowIntensity: 1.0,
  autoWalk: true,
};

/**
 * Replaces {NAME} and {SENDER_NAME} tokens case-insensitively with the configured names.
 */
export function applyTokens(
  text: string,
  theirName: string,
  yourName: string
): string {
  const name = theirName.trim() || 'You';
  const sender = yourName.trim() || 'Me';
  return text
    .replace(/\{NAME\}/gi, name)
    .replace(/\{SENDER_NAME\}/gi, sender);
}
