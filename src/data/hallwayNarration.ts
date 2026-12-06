import type { VoiceCaptionCue } from '../types/game';

/**
 * Configurable Mystery Man hallway narration script & fallback timings.
 * Drop real MP3/OGG recordings into public/audio/hallway/ and register them
 * inside public/audio/tracks.json -> "availableVoiceNarration" to drive exact playback.
 */
export const HALLWAY_NARRATION_CUES: VoiceCaptionCue[] = [
  {
    id: 'hallway-01',
    speaker: 'Mystery Man',
    text: "Alright, detective. We've got a strange one today.",
    audioAssetPath: '/audio/hallway/01_strange_case.mp3',
    startTimeSec: 1.0,
    endTimeSec: 4.3,
    fallbackDurationSec: 3.3,
  },
  {
    id: 'hallway-02',
    speaker: 'Mystery Man',
    text: 'A girl has gone missing. No clear explanation, no obvious trail.',
    audioAssetPath: '/audio/hallway/02_missing_girl.mp3',
    startTimeSec: 4.7,
    endTimeSec: 8.8,
    fallbackDurationSec: 4.1,
  },
  {
    id: 'hallway-03',
    speaker: 'Mystery Man',
    text: 'But we did find something interesting. Six people who seem to know her pretty well.',
    audioAssetPath: '/audio/hallway/03_six_people.mp3',
    startTimeSec: 9.2,
    endTimeSec: 14.0,
    fallbackDurationSec: 4.8,
  },
  {
    id: 'hallway-04',
    speaker: 'Mystery Man',
    text: "They've all got stories to tell. And apparently, she left behind a scrapbook.",
    audioAssetPath: '/audio/hallway/04_scrapbook.mp3',
    startTimeSec: 14.4,
    endTimeSec: 19.1,
    fallbackDurationSec: 4.7,
  },
  {
    id: 'hallway-05',
    speaker: 'Mystery Man',
    text: "Let's see what we can find.",
    audioAssetPath: '/audio/hallway/05_lets_see.mp3',
    startTimeSec: 19.5,
    endTimeSec: 23.0,
    fallbackDurationSec: 3.5,
  },
];

export const HALLWAY_FINAL_CUE_START_SEC =
  HALLWAY_NARRATION_CUES[HALLWAY_NARRATION_CUES.length - 1].startTimeSec;

export const HALLWAY_NARRATION_END_SEC =
  HALLWAY_NARRATION_CUES[HALLWAY_NARRATION_CUES.length - 1].endTimeSec;

/**
 * Timed breakthrough cues after the Evidence Board is solved.
 */
export const COLLEAGUE_ALERT_CUES: VoiceCaptionCue[] = [
  {
    id: 'alert-01',
    speaker: 'Mystery Man',
    text: 'Wait... hold on. I think I know where she is.',
    audioAssetPath: '/audio/story/alert_01.mp3',
    startTimeSec: 0.2,
    endTimeSec: 2.8,
    fallbackDurationSec: 2.6,
  },
  {
    id: 'alert-02',
    speaker: 'Mystery Man',
    text: 'Come on. We need to go.',
    audioAssetPath: '/audio/story/alert_02.mp3',
    startTimeSec: 3.0,
    endTimeSec: 5.2,
    fallbackDurationSec: 2.2,
  },
];

/**
 * Timed car journey cues — captions only, zero dialogue boxes.
 */
export const CAR_JOURNEY_CUES: VoiceCaptionCue[] = [
  {
    id: 'car-01',
    speaker: 'Mystery Man',
    text: "Quite a case today, wasn't it? Six witnesses and not a single one looked worried.",
    audioAssetPath: '/audio/car/01_six_witnesses.mp3',
    startTimeSec: 0.4,
    endTimeSec: 4.2,
    fallbackDurationSec: 3.8,
  },
  {
    id: 'car-02',
    speaker: 'Mystery Man',
    text: 'Notice how oddly specific their clues were? That pink coat, old photos, the hidden letter...',
    audioAssetPath: '/audio/car/02_specific_clues.mp3',
    startTimeSec: 4.5,
    endTimeSec: 8.8,
    fallbackDurationSec: 4.3,
  },
  {
    id: 'car-03',
    speaker: 'Mystery Man',
    text: "Truth is, I didn't bring you down that hallway just to solve a stranger's case.",
    audioAssetPath: '/audio/car/03_truth.mp3',
    startTimeSec: 9.1,
    endTimeSec: 13.0,
    fallbackDurationSec: 3.9,
  },
  {
    id: 'car-04',
    speaker: 'Mystery Man',
    text: "Look up ahead—sunset over Scenic Overlook. We're here.",
    audioAssetPath: '/audio/car/04_overlook.mp3',
    startTimeSec: 13.3,
    endTimeSec: 16.8,
    fallbackDurationSec: 3.5,
  },
];

/**
 * Timed Scenic Overlook Identity Reveal cues.
 */
export const IDENTITY_REVEAL_CUES: VoiceCaptionCue[] = [
  {
    id: 'reveal-01',
    speaker: 'Mystery Man',
    text: 'Take one more look at all the clues we gathered today, Detective.',
    audioAssetPath: '/audio/reveal/01_clues.mp3',
    startTimeSec: 0.4,
    endTimeSec: 3.8,
    fallbackDurationSec: 3.4,
  },
  {
    id: 'reveal-02',
    speaker: 'Mystery Man',
    text: "The shared memories. The hidden letter. And the bright pink coat you're wearing right now.",
    audioAssetPath: '/audio/reveal/02_pink_coat.mp3',
    startTimeSec: 4.1,
    endTimeSec: 8.2,
    fallbackDurationSec: 4.1,
  },
  {
    id: 'reveal-03',
    speaker: 'Mystery Man',
    text: 'None of your friends were reporting someone missing...',
    audioAssetPath: '/audio/reveal/03_not_missing.mp3',
    startTimeSec: 8.5,
    endTimeSec: 11.7,
    fallbackDurationSec: 3.2,
  },
  {
    id: 'reveal-04',
    speaker: 'Mystery Man',
    text: "They were describing YOU. Happy Birthday—today was all about celebrating you.",
    audioAssetPath: '/audio/reveal/04_happy_birthday.mp3',
    startTimeSec: 12.0,
    endTimeSec: 16.0,
    fallbackDurationSec: 4.0,
  },
];

export const DINNER_ARRIVE_CUE: VoiceCaptionCue = {
  id: 'dinner-arrive',
  speaker: 'Mystery Man',
  text: 'Come sit with me—the candles are lit, and I had them make something special.',
  audioAssetPath: '/audio/dinner/01_candles.mp3',
  startTimeSec: 0,
  endTimeSec: 4.2,
  fallbackDurationSec: 4.2,
};

export const DINNER_MOMO_COMMENT_CUE: VoiceCaptionCue = {
  id: 'dinner-momo',
  speaker: 'Mystery Man',
  text: "Of course I wasn't going to forget your favourite.",
  audioAssetPath: '/audio/dinner/02_momos.mp3',
  startTimeSec: 0,
  endTimeSec: 4.0,
  fallbackDurationSec: 4.0,
};

export const DINNER_PHOTO_CUE: VoiceCaptionCue = {
  id: 'dinner-photo',
  speaker: 'Mystery Man',
  text: "Wait, hold that smile! Let's take a picture before we join everyone at the club.",
  audioAssetPath: '/audio/dinner/03_photo.mp3',
  startTimeSec: 0,
  endTimeSec: 4.2,
  fallbackDurationSec: 4.2,
};

export const PROPOSAL_ACCEPTED_CUE: VoiceCaptionCue = {
  id: 'proposal-yes',
  speaker: 'Mystery Man',
  text: "Best twist ending I could have dreamed of. Let's go celebrate!",
  audioAssetPath: '/audio/proposal/accepted.mp3',
  startTimeSec: 0,
  endTimeSec: 3.0,
  fallbackDurationSec: 3.0,
};

export const PROPOSAL_DECLINED_CUE: VoiceCaptionCue = {
  id: 'proposal-no',
  speaker: 'Mystery Man',
  text: "Thank you for being honest. No pressure at all—your friends are waiting at the club to celebrate you!",
  audioAssetPath: '/audio/proposal/declined.mp3',
  startTimeSec: 0,
  endTimeSec: 4.0,
  fallbackDurationSec: 4.0,
};

export const CLUB_YES_CAPTION_CUE: VoiceCaptionCue = {
  id: 'club-yes',
  speaker: 'Celebration',
  text: 'All six friends and your partner are cheering on the dance floor—happy birthday!',
  audioAssetPath: '/audio/club/celebration_yes.mp3',
  startTimeSec: 0,
  endTimeSec: 6.0,
  fallbackDurationSec: 6.0,
};

export const CLUB_NO_CAPTION_CUE: VoiceCaptionCue = {
  id: 'club-no',
  speaker: 'Friends',
  text: 'Your favorite six friends turned the whole club into a birthday party for you!',
  audioAssetPath: '/audio/club/celebration_no.mp3',
  startTimeSec: 0,
  endTimeSec: 6.0,
  fallbackDurationSec: 6.0,
};

/**
 * Pure time-based subtitle resolver independent of frame rate.
 */
export function resolveActiveNarrationCue(
  elapsedSec: number,
  cues: VoiceCaptionCue[] = HALLWAY_NARRATION_CUES
): VoiceCaptionCue | null {
  for (const cue of cues) {
    if (elapsedSec >= cue.startTimeSec && elapsedSec <= cue.endTimeSec) {
      return cue;
    }
  }
  return null;
}
