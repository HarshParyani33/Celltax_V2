import type { HallwayNarrationCue } from '../types/game';

/**
 * Configurable Mystery Man hallway narration script & fallback timings.
 * Drop real MP3/OGG recordings into public/audio/hallway/ and register them
 * inside public/audio/tracks.json -> "availableVoiceNarration" to drive exact playback.
 */
export const HALLWAY_NARRATION_CUES: HallwayNarrationCue[] = [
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
 * Pure time-based subtitle resolver independent of frame rate.
 */
export function resolveActiveNarrationCue(
  elapsedSec: number,
  cues: HallwayNarrationCue[] = HALLWAY_NARRATION_CUES
): HallwayNarrationCue | null {
  for (const cue of cues) {
    if (elapsedSec >= cue.startTimeSec && elapsedSec <= cue.endTimeSec) {
      return cue;
    }
  }
  return null;
}
