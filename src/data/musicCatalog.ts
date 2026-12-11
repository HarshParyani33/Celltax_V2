export type MusicSceneId =
  | 'menu'
  | 'briefing'
  | 'investigation'
  | 'witness'
  | 'scrapbook'
  | 'evidence_board'
  | 'car_journey'
  | 'identity_reveal'
  | 'proposal'
  | 'dinner_date'
  | 'club_disco'
  | 'birthday_letter';

export interface SceneMusicSelectionContext {
  chapter: string;
  activeOverlay: string;
  showFinalLetter: boolean;
  isPaused: boolean;
}

/**
 * Pure mapper translating game state into one of the 11 soundtrack scenes.
 * Preserves track continuity across modals/interfaces belonging to the same environment.
 */
export function resolveMusicScene(ctx: SceneMusicSelectionContext): MusicSceneId {
  if (ctx.showFinalLetter) return 'birthday_letter';
  if (ctx.chapter === 'intro') return 'menu';
  if (ctx.isPaused && ctx.chapter === 'investigation') return 'briefing';

  if (ctx.chapter === 'investigation') {
    if (ctx.activeOverlay === 'witness' || ctx.activeOverlay === 'witness_desk') {
      return 'witness';
    }
    if (ctx.activeOverlay === 'scrapbook') return 'scrapbook';
    if (ctx.activeOverlay === 'evidence_board') return 'evidence_board';
    return 'investigation';
  }

  if (ctx.chapter === 'colleague_alert') return 'investigation';
  if (ctx.chapter === 'car_cutscene') return 'car_journey';
  if (ctx.chapter === 'identity_reveal') return 'identity_reveal';
  if (
    ctx.chapter === 'overlook_explore' ||
    ctx.chapter === 'proposal' ||
    ctx.chapter === 'proposal_declined_ending'
  ) {
    return 'proposal';
  }
  if (ctx.chapter === 'date_scene') return 'dinner_date';
  return 'menu';
}

export interface MusicTrackDefinition {
  id: MusicSceneId;
  title: string;
  mood: string;
  assetPath: string;
  tempoMs: number;
  chords: number[][];
  melodyNotes: (number | null)[];
  padWarmth: boolean;
  toneType: 'sine' | 'triangle';
}

export const MUSIC_TRACK_CATALOG: Record<MusicSceneId, MusicTrackDefinition> = {
  menu: {
    id: 'menu',
    title: 'Twilight Prologue',
    mood: 'Mysterious ambient piano',
    assetPath: '/audio/bgm/01_menu.mp3',
    tempoMs: 680,
    chords: [
      [220.0, 261.63, 329.63, 493.88],
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 329.63],
      [164.81, 220.0, 246.94, 329.63],
    ],
    melodyNotes: [659.25, 523.25, 493.88, null, 587.33, 523.25, 440.0, null],
    padWarmth: true,
    toneType: 'sine',
  },
  briefing: {
    id: 'briefing',
    title: 'Case Dossier #012',
    mood: 'Purposeful investigative pulse',
    assetPath: '/audio/bgm/02_briefing.mp3',
    tempoMs: 560,
    chords: [
      [130.81, 196.0, 233.08, 311.13],
      [207.65, 261.63, 311.13, 392.0],
      [174.61, 207.65, 261.63, 311.13],
      [196.0, 261.63, 293.66, 392.0],
    ],
    melodyNotes: [523.25, null, 466.16, 392.0, 415.3, null, 392.0, 349.23],
    padWarmth: false,
    toneType: 'triangle',
  },
  investigation: {
    id: 'investigation',
    title: 'Detective Study',
    mood: 'Subtle cozy mystery atmosphere',
    assetPath: '/audio/bgm/03_investigation.mp3',
    tempoMs: 580,
    chords: [
      [146.83, 220.0, 261.63, 329.63],
      [116.54, 174.61, 220.0, 293.66],
      [196.0, 233.08, 293.66, 349.23],
      [220.0, 293.66, 329.63, 392.0],
    ],
    melodyNotes: [587.33, null, 523.25, 440.0, 466.16, null, 440.0, 392.0],
    padWarmth: true,
    toneType: 'triangle',
  },
  witness: {
    id: 'witness',
    title: 'Warm Testimonies',
    mood: 'Quiet ambient instrumental',
    assetPath: '/audio/bgm/04_witness.mp3',
    tempoMs: 700,
    chords: [
      [196.0, 246.94, 293.66, 369.99],
      [164.81, 246.94, 293.66, 369.99],
      [130.81, 196.0, 246.94, 293.66],
      [146.83, 220.0, 246.94, 369.99],
    ],
    melodyNotes: [587.33, 493.88, null, 659.25, 587.33, null, 493.88, 440.0],
    padWarmth: true,
    toneType: 'sine',
  },
  scrapbook: {
    id: 'scrapbook',
    title: 'Pressed Petals',
    mood: 'Nostalgic 3/4 piano',
    assetPath: '/audio/bgm/05_scrapbook.mp3',
    tempoMs: 620,
    chords: [
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 349.23],
      [116.54, 174.61, 220.0, 293.66],
      [130.81, 196.0, 233.08, 293.66],
    ],
    melodyNotes: [698.46, 659.25, 523.25, 587.33, 523.25, 440.0, 466.16, 523.25],
    padWarmth: true,
    toneType: 'sine',
  },
  evidence_board: {
    id: 'evidence_board',
    title: 'Red Threads',
    mood: 'Restrained suspense',
    assetPath: '/audio/bgm/06_evidence_board.mp3',
    tempoMs: 500,
    chords: [
      [164.81, 196.0, 246.94, 329.63],
      [130.81, 196.0, 246.94, 329.63],
      [110.0, 196.0, 246.94, 329.63],
      [123.47, 164.81, 246.94, 329.63],
    ],
    melodyNotes: [493.88, null, 523.25, null, 440.0, 493.88, null, 392.0],
    padWarmth: false,
    toneType: 'triangle',
  },
  car_journey: {
    id: 'car_journey',
    title: 'Golden Highway',
    mood: 'Dreamy cinematic instrumental',
    assetPath: '/audio/bgm/07_car_journey.mp3',
    tempoMs: 540,
    chords: [
      [146.83, 220.0, 277.18, 329.63],
      [138.59, 220.0, 277.18, 329.63],
      [123.47, 220.0, 293.66, 369.99],
      [196.0, 246.94, 293.66, 369.99],
    ],
    melodyNotes: [587.33, 659.25, 739.99, 659.25, 587.33, 739.99, 880.0, null],
    padWarmth: true,
    toneType: 'sine',
  },
  identity_reveal: {
    id: 'identity_reveal',
    title: 'The Extraordinary One',
    mood: 'Emotional piano & warm strings',
    assetPath: '/audio/bgm/08_identity_reveal.mp3',
    tempoMs: 740,
    chords: [
      [155.56, 233.08, 293.66, 392.0],
      [130.81, 233.08, 293.66, 392.0],
      [207.65, 261.63, 311.13, 392.0],
      [233.08, 293.66, 349.23, 392.0],
    ],
    melodyNotes: [622.25, 587.33, 622.25, 783.99, 698.46, null, 622.25, 587.33],
    padWarmth: true,
    toneType: 'sine',
  },
  proposal: {
    id: 'proposal',
    title: 'Sunset Question',
    mood: 'Intimate romantic piano',
    assetPath: '/audio/bgm/09_proposal.mp3',
    tempoMs: 760,
    chords: [
      [207.65, 261.63, 311.13, 392.0],
      [174.61, 261.63, 311.13, 392.0],
      [138.59, 207.65, 261.63, 349.23],
      [155.56, 233.08, 261.63, 392.0],
    ],
    melodyNotes: [622.25, 523.25, 622.25, 830.61, 783.99, null, 698.46, 622.25],
    padWarmth: true,
    toneType: 'sine',
  },
  dinner_date: {
    id: 'dinner_date',
    title: 'Candlelight Terrace',
    mood: 'Warm instrumental dinner jazz-piano',
    assetPath: '/audio/bgm/10_dinner_date.mp3',
    tempoMs: 650,
    chords: [
      [130.81, 196.0, 246.94, 329.63],
      [220.0, 261.63, 329.63, 493.88],
      [174.61, 220.0, 293.66, 329.63],
      [196.0, 246.94, 293.66, 329.63],
    ],
    melodyNotes: [659.25, 587.33, 523.25, 659.25, 783.99, 659.25, 587.33, 493.88],
    padWarmth: true,
    toneType: 'sine',
  },
  club_disco: {
    id: 'club_disco',
    title: "Let's Nacho — Club Floor",
    mood: 'High-energy celebratory disco dance',
    assetPath: '/audio/bgm/12_club_disco.mp3',
    tempoMs: 420,
    chords: [
      [196.0, 246.94, 293.66, 392.0],
      [220.0, 261.63, 329.63, 440.0],
      [174.61, 220.0, 261.63, 349.23],
      [196.0, 246.94, 293.66, 392.0],
    ],
    melodyNotes: [783.99, 880.0, 987.77, 880.0, 783.99, 659.25, 783.99, 987.77],
    padWarmth: false,
    toneType: 'triangle',
  },
  birthday_letter: {
    id: 'birthday_letter',
    title: 'Always Yours',
    mood: 'Heartfelt celebratory piano',
    assetPath: '/audio/bgm/11_birthday_letter.mp3',
    tempoMs: 740,
    chords: [
      [196.0, 246.94, 293.66, 369.99],
      [185.0, 220.0, 293.66, 369.99],
      [164.81, 246.94, 293.66, 392.0],
      [130.81, 196.0, 246.94, 293.66],
    ],
    melodyNotes: [783.99, 739.99, 659.25, 587.33, 659.25, 739.99, 783.99, 987.77],
    padWarmth: true,
    toneType: 'sine',
  },
};
