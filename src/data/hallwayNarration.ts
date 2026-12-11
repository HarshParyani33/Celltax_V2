import type { VoiceCaptionCue } from '../types/game';

/**
 * Configurable Mystery Man hallway narration script & fallback timings.
 * Drop real MP3/OGG recordings into public/audio/hallway/ and register them
 * inside public/audio/tracks.json -> "availableVoiceNarration" to drive exact playback.
 */
export const HALLWAY_NARRATION_CUES: VoiceCaptionCue[] = [
  {
    id: 'hallway-01',
    speaker: 'Partner',
    text: "Alright, detective. We've got a strange one today.",
    audioAssetPath: '/audio/hallway/01_strange_case.mp3',
    startTimeSec: 1.0,
    endTimeSec: 4.3,
    fallbackDurationSec: 3.3,
  },
  {
    id: 'hallway-02',
    speaker: 'Partner',
    text: 'A girl has gone missing. No clear explanation, no obvious trail.',
    audioAssetPath: '/audio/hallway/02_missing_girl.mp3',
    startTimeSec: 4.7,
    endTimeSec: 8.8,
    fallbackDurationSec: 4.1,
  },
  {
    id: 'hallway-03',
    speaker: 'Partner',
    text: 'But we did find something interesting. Six people who seem to know her pretty well.',
    audioAssetPath: '/audio/hallway/03_six_people.mp3',
    startTimeSec: 9.2,
    endTimeSec: 14.0,
    fallbackDurationSec: 4.8,
  },
  {
    id: 'hallway-04',
    speaker: 'Partner',
    text: "They've all got stories to tell. And apparently, she left behind a scrapbook.",
    audioAssetPath: '/audio/hallway/04_scrapbook.mp3',
    startTimeSec: 14.4,
    endTimeSec: 19.1,
    fallbackDurationSec: 4.7,
  },
  {
    id: 'hallway-05',
    speaker: 'Partner',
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
    speaker: 'Partner',
    text: "I think we know where she is. Come on. I'll take you there.",
    audioAssetPath: '/audio/story/alert_01.mp3',
    startTimeSec: 0.2,
    endTimeSec: 5.0,
    fallbackDurationSec: 4.8,
  },
];

/**
 * Timed car journey cues — captions only, zero dialogue boxes.
 */
export const CAR_JOURNEY_CUES: VoiceCaptionCue[] = [
  {
    id: 'car-01',
    speaker: 'Partner',
    text: "Quite a case today, wasn't it? Six witnesses and not a single one looked worried.",
    audioAssetPath: '/audio/colleague/car_journey.mp3',
    startTimeSec: 0.4,
    endTimeSec: 6.5,
    fallbackDurationSec: 6.1,
  },
  {
    id: 'car-02',
    speaker: 'Partner',
    text: 'Notice how oddly specific their clues were? That pink coat, old photos, the hidden letter...',
    audioAssetPath: '/audio/colleague/car_journey.mp3',
    startTimeSec: 6.8,
    endTimeSec: 13.5,
    fallbackDurationSec: 6.7,
  },
  {
    id: 'car-03',
    speaker: 'Partner',
    text: "Truth is, I didn't bring you down that hallway just to solve a stranger's case.",
    audioAssetPath: '/audio/colleague/car_journey.mp3',
    startTimeSec: 13.8,
    endTimeSec: 20.0,
    fallbackDurationSec: 6.2,
  },
  {
    id: 'car-04',
    speaker: 'Partner',
    text: "Look up ahead—sunset over Scenic Overlook. We're here.",
    audioAssetPath: '/audio/colleague/car_journey.mp3',
    startTimeSec: 20.3,
    endTimeSec: 26.0,
    fallbackDurationSec: 5.7,
  },
];

/**
 * Timed Scenic Overlook Identity Reveal cues.
 */
export const IDENTITY_REVEAL_CUES: VoiceCaptionCue[] = [
  {
    id: 'reveal-01',
    speaker: 'Partner',
    text: 'Take one more look at all the clues we gathered today, Detective.',
    audioAssetPath: '/audio/colleague/scenic_overlook.mp3',
    startTimeSec: 0.4,
    endTimeSec: 5.5,
    fallbackDurationSec: 5.1,
  },
  {
    id: 'reveal-02',
    speaker: 'Partner',
    text: "The shared memories. The hidden letter. And the bright pink coat you're wearing right now.",
    audioAssetPath: '/audio/colleague/scenic_overlook.mp3',
    startTimeSec: 5.8,
    endTimeSec: 11.8,
    fallbackDurationSec: 6.0,
  },
  {
    id: 'reveal-03',
    speaker: 'Partner',
    text: 'None of your friends were reporting someone missing...',
    audioAssetPath: '/audio/colleague/scenic_overlook.mp3',
    startTimeSec: 12.1,
    endTimeSec: 16.5,
    fallbackDurationSec: 4.4,
  },
  {
    id: 'reveal-04',
    speaker: 'Partner',
    text: "They were describing YOU. Happy Birthday—today was all about celebrating you.",
    audioAssetPath: '/audio/colleague/scenic_overlook.mp3',
    startTimeSec: 16.8,
    endTimeSec: 22.2,
    fallbackDurationSec: 5.4,
  },
];

export const DINNER_ARRIVE_CUE: VoiceCaptionCue = {
  id: 'dinner-arrive',
  speaker: 'Partner',
  text: 'Come sit with me—the candles are lit, and I had them make something special.',
  audioAssetPath: '/audio/colleague/dinner.mp3',
  startTimeSec: 0,
  endTimeSec: 7.0,
  fallbackDurationSec: 7.0,
};

export const DINNER_MOMO_COMMENT_CUE: VoiceCaptionCue = {
  id: 'dinner-momo',
  speaker: 'Partner',
  text: "Of course I wasn't going to forget your favourite.",
  audioAssetPath: '/audio/colleague/momos_and_picture.mp3',
  startTimeSec: 0,
  endTimeSec: 10.7,
  fallbackDurationSec: 10.7,
};

export const DINNER_PHOTO_CUE: VoiceCaptionCue = {
  id: 'dinner-photo',
  speaker: 'Partner',
  text: "Wait, hold that smile! Let's take a picture before we join everyone at the club.",
  audioAssetPath: '/audio/colleague/momos_and_picture.mp3',
  startTimeSec: 0,
  endTimeSec: 10.7,
  fallbackDurationSec: 10.7,
};

export const PROPOSAL_ASK_CUE: VoiceCaptionCue = {
  id: 'proposal-ask',
  speaker: 'Partner',
  text: "Will you be my girlfriend?",
  audioAssetPath: '/audio/colleague/proposal.mp3',
  startTimeSec: 0,
  endTimeSec: 6.2,
  fallbackDurationSec: 6.2,
};

export const PROPOSAL_ACCEPTED_CUE: VoiceCaptionCue = {
  id: 'proposal-yes',
  speaker: 'Partner',
  text: "Best twist ending I could have dreamed of. Let's go celebrate!",
  audioAssetPath: '/audio/colleague/yes.mp3',
  startTimeSec: 0,
  endTimeSec: 6.4,
  fallbackDurationSec: 6.4,
};

export const PROPOSAL_DECLINED_CUE: VoiceCaptionCue = {
  id: 'proposal-no',
  speaker: 'Partner',
  text: "Thank you for being honest. No pressure at all—your friends are waiting at the club to celebrate you!",
  audioAssetPath: '/audio/colleague/no.mp3',
  startTimeSec: 0,
  endTimeSec: 4.5,
  fallbackDurationSec: 4.5,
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
