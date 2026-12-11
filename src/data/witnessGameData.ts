import type {
  EvidenceBoardCard,
  EvidenceConnectionRule,
  MysteryRecordingData,
  RoomBounds,
  RoomObstacle,
  ScrapbookPageEntry,
  WitnessCaptionSegment,
  WitnessData,
} from '../types/game';

/**
 * Pure timestamp resolver mapping audio playback seconds to the active caption segment.
 * Uses half-open [start, end) intervals so adjacent lines never overlap and gaps clear captions.
 */
export function resolveWitnessCaptionSegment(
  playbackSec: number,
  segments: WitnessCaptionSegment[]
): WitnessCaptionSegment | null {
  if (!segments || segments.length === 0 || !Number.isFinite(playbackSec) || playbackSec < 0) {
    return null;
  }
  for (const seg of segments) {
    if (playbackSec >= seg.startTimeSec && playbackSec < seg.endTimeSec) {
      return seg;
    }
  }
  return null;
}

export const HALLWAY_BOUNDS: RoomBounds = {
  minX: -2.4,
  maxX: 2.4,
  minZ: -12.2,
  maxZ: 10.6,
};

export const HALLWAY_DOOR_TARGET: [number, number, number] = [0, 0, -11.4];

export const INVESTIGATION_ROOM_BOUNDS: RoomBounds = {
  minX: -9.3,
  maxX: 9.3,
  minZ: -7.8,
  maxZ: 7.8,
};

export const COLLEAGUE_POSITION: [number, number, number] = [-1.4, 0, 5.1];

export const STATION_COORDS = {
  witnessDesk: [-5.5, 0, -2.5] as [number, number, number],
  witnessDeskInteractPoint: [-5.5, 0, -0.9] as [number, number, number],
  mysteryRecordingInteractPoint: [-6.75, 0, -0.95] as [number, number, number],
  scrapbookTable: [6.0, 0, 3.0] as [number, number, number],
  evidenceBoardWall: [1.8, 2.2, -8.2] as [number, number, number],
  evidenceBoardInteractPoint: [1.8, 0, -6.2] as [number, number, number],
};

/**
 * Classified audio clue from an unidentified caller — separate from the 6 witness NPCs.
 * Drop a real MP3/OGG recording at audioAssetPath and register it under
 * public/audio/tracks.json -> "availableEvidenceAudio" to play the real audio file.
 */
export const MYSTERY_RECORDING_FILE: MysteryRecordingData = {
  id: 'file-07-unidentified',
  fileCode: 'FILE 07',
  label: 'UNIDENTIFIED RECORDING — FILE 07',
  classification: 'RESTRICTED // AUDIO CLUE',
  sourceLabel: 'Unidentified Male Caller (Encrypted Tape)',
  duration: '0:24',
  audioAssetPath: '/audio/evidence/file_07_unidentified.mp3',
  unlockRequirement: {
    minWitnessesInterviewed: 2,
    hint: 'Interview at least 2 witnesses to decrypt the full audio waveform.',
  },
  summaryClue:
    'The unknown caller carefully arranged six witnesses, keepsakes, and a coastal trail so she could piece together how cherished she is—before reaching Scenic Overlook at sunset.',
  transcriptLines: [
    {
      id: 'rec-01',
      timeLabel: '0:00',
      text: '[Transcript Placeholder — 0:00]: "Make sure all six of you keep her clues warm, honest, and easy to follow... especially the scrapbook."',
    },
    {
      id: 'rec-02',
      timeLabel: '0:08',
      text: '[Transcript Placeholder — 0:08]: "Don\'t spoil anything too early. She\'s sharp—she\'ll recognize every habit once she sees them side by side."',
    },
    {
      id: 'rec-03',
      timeLabel: '0:16',
      text: '[Transcript Placeholder — 0:16]: "By the time she connects the final clue on that corkboard, I\'ll take her straight up the ridge myself."',
    },
  ],
};

export const WITNESS_NPCS: WitnessData[] = [
  {
    id: 'witness-01',
    index: 1,
    displayName: 'Pragati — The Observer',
    shortName: 'Pragati',
    relationship: 'The Observer',
    modelUrl: '/models/characters/witness_06.glb',
    accentColor: '#9878a8',
    jacketColorName: 'Lavender Tweed',
    accessoryLabel: 'Detective Cap',
    personality:
      'Sharp-eyed observer who catches every nervous tic, sleep tantrum, and small daily habit.',
    voiceRecording: {
      assetPath: '/audio/witnesses/pragati.mp3',
      durationSec: 27,
      durationLabel: '0:27',
      format: 'mp3',
    },
    captionSegments: [
      {
        id: 'w1-01',
        startTimeSec: 0,
        endTimeSec: 3,
        timeLabel: '0:00–0:03',
        text: "There's something about her that I think you should know.",
      },
      {
        id: 'w1-02',
        startTimeSec: 3,
        endTimeSec: 7,
        timeLabel: '0:03–0:07',
        text: "Whenever she's nervous, she has this peculiar habit of blowing on her nails.",
      },
      {
        id: 'w1-03',
        startTimeSec: 7,
        endTimeSec: 13,
        timeLabel: '0:07–0:13',
        text: "And don't let your guard down around her; she has this habit of randomly pinching people for fun.",
      },
      {
        id: 'w1-04',
        startTimeSec: 13,
        endTimeSec: 20,
        timeLabel: '0:13–0:20',
        text: 'She also claims to be an early riser, but somehow five minutes after waking up, she flies straight back into the bed.',
      },
      {
        id: 'w1-05',
        startTimeSec: 20,
        endTimeSec: 24,
        timeLabel: '0:20–0:24',
        text: 'And getting her out of bed—well, be prepared for a whole lot of tantrums.',
      },
      {
        id: 'w1-06',
        startTimeSec: 24,
        endTimeSec: 27,
        timeLabel: '0:24–0:27',
        text: 'Strange little habits, I know.',
      },
    ],
    evidenceSummary:
      'Observed habits: blowing on nails when nervous, random pinching, claiming to rise early before jumping straight back into bed, and wake-up tantrums.',
    evidenceClue:
      'Habits & Sleep Clue (Pragati): Blows on her nails when nervous, pinches people randomly, and flies back into bed five minutes after "waking up early."',
    scrapbookConnectionTitle: 'Scrapbook Ch. I — Personal Habits & Morning Joke',
    associatedScrapbookPageId: 'page-01',
    associatedBoardCardId: 'card-w1-pragati',
    photoUrl: '/images/memories/pragati.jpeg',
    position: [1.8, 0, -3.4],
    rotation: -0.45,
    locationInRoom: 'Near Evidence Board Wall',
  },
  {
    id: 'witness-02',
    index: 2,
    displayName: 'Sakshi — Keeper of Memories',
    shortName: 'Sakshi',
    relationship: 'Keeper of Memories',
    modelUrl: '/models/characters/witness_01.glb',
    accentColor: '#c96c5d',
    jacketColorName: 'Coral Terracotta',
    accessoryLabel: 'Warm Scarf',
    personality:
      'Warm storyteller who remembers every stage move, expression, laugh, and iconic nickname.',
    voiceRecording: {
      assetPath: '/audio/witnesses/sakshi.mp3',
      durationSec: 51,
      durationLabel: '0:51',
      format: 'mp3',
    },
    captionSegments: [
      {
        id: 'w2-01',
        startTimeSec: 0,
        endTimeSec: 5,
        timeLabel: '0:00–0:05',
        text: "Okay. So, Mango Dolly—that's the first clue I did give you about her.",
      },
      {
        id: 'w2-02',
        startTimeSec: 5,
        endTimeSec: 13,
        timeLabel: '0:05–0:13',
        text: "And there's a very big myth about her, that too with some beat, that she can't dance. Well, this is a very wrong allegation I have to say.",
      },
      {
        id: 'w2-03',
        startTimeSec: 13,
        endTimeSec: 18,
        timeLabel: '0:13–0:18',
        text: 'You can hear her laugh from miles away. She is the perfect fit for any gathering.',
      },
      {
        id: 'w2-04',
        startTimeSec: 18,
        endTimeSec: 24,
        timeLabel: '0:18–0:24',
        text: "And if she's in the group, I can bet you nobody around her is going to get bored.",
      },
      {
        id: 'w2-05',
        startTimeSec: 24,
        endTimeSec: 31,
        timeLabel: '0:24–0:31',
        text: 'She may not be very much expressive with her words, I know her, but her face speaks a lot.',
      },
      {
        id: 'w2-06',
        startTimeSec: 31,
        endTimeSec: 36,
        timeLabel: '0:31–0:36',
        text: 'Whenever I miss her, I remember her crazy acting skills.',
      },
      {
        id: 'w2-07',
        startTimeSec: 36,
        endTimeSec: 42,
        timeLabel: '0:36–0:42',
        text: "If you ask me where she is, she's probably somewhere in the world making everyone around her laugh.",
      },
      {
        id: 'w2-08',
        startTimeSec: 42,
        endTimeSec: 51,
        timeLabel: '0:42–0:51',
        text: "And if you ask me one last question, that when will she arrive, I have to say that she is probably running because she's already late.",
      },
    ],
    evidenceSummary:
      'Personal nickname "Mango Dolly", undeniable dance rhythm, trademark laugh, expressive face, crazy acting skills, and always running late.',
    evidenceClue:
      'Mango Dolly Clue (Sakshi): Distinct nickname "Mango Dolly"—dances on beat, laughs loud enough to hear from miles away, acts wildly, and runs late.',
    scrapbookConnectionTitle: 'Scrapbook Ch. II — "Mango Dolly" & Personality Notes',
    associatedScrapbookPageId: 'page-02',
    associatedBoardCardId: 'card-w2-sakshi',
    photoUrl: '/images/memories/sakshi.jpeg',
    position: [-6.8, 0, -5.2],
    rotation: 0.55,
    locationInRoom: 'Near North-West Bookshelf',
  },
  {
    id: 'witness-03',
    index: 3,
    displayName: 'Nivedya — Emotional Witness',
    shortName: 'Nivedya',
    relationship: 'Emotional Witness',
    modelUrl: '/models/characters/witness_05.glb',
    accentColor: '#b86e83',
    jacketColorName: 'Rosewood Plum',
    accessoryLabel: 'Satchel Bag',
    personality:
      'Heartfelt and deeply loyal friend who cherishes every difficult hour they walked through together.',
    voiceRecording: {
      assetPath: '/audio/witnesses/nivedya.mp3',
      durationSec: 37,
      durationLabel: '0:37',
      format: 'mp3',
    },
    captionSegments: [
      {
        id: 'w3-01',
        startTimeSec: 0,
        endTimeSec: 6,
        timeLabel: '0:00–0:06',
        text: 'So, uh, like one thing I truly appreciate about her is the way she stands by people, especially during difficult times.',
      },
      {
        id: 'w3-02',
        startTimeSec: 6,
        endTimeSec: 14,
        timeLabel: '0:06–0:14',
        text: 'And, like, she has always been there for me and supported me whenever I needed help, and that is something I will always be grateful for.',
      },
      {
        id: 'w3-03',
        startTimeSec: 14,
        endTimeSec: 22,
        timeLabel: '0:14–0:22',
        text: 'Uh, like then I will also cherish the moments of three of us spending time together, especially with her baby.',
      },
      {
        id: 'w3-04',
        startTimeSec: 22,
        endTimeSec: 27,
        timeLabel: '0:22–0:27',
        text: 'Uh, like, so those moments hold a special place in my heart.',
      },
      {
        id: 'w3-05',
        startTimeSec: 27,
        endTimeSec: 37,
        timeLabel: '0:27–0:37',
        text: "She's truly one of the people I value most in my life, and I am grateful for all the wonderful memories we had shared, and especially, uh, going—going behind my crush.",
      },
    ],
    evidenceSummary:
      'Standing by friends in difficult times, constant support, three-of-us memories with her baby, and going behind her crush.',
    evidenceClue:
      'Meaningful Bond Clue (Nivedya): Always stands by friends in hard times; cherished memories of the three of them (including with her baby) and going behind her crush.',
    scrapbookConnectionTitle: 'Scrapbook Ch. III — Meaningful Support & Trio Memories',
    associatedScrapbookPageId: 'page-03',
    associatedBoardCardId: 'card-w3-nivedya',
    photoUrl: '/images/memories/nivedya.jpeg',
    position: [1.2, 0, 4.6],
    rotation: 2.85,
    locationInRoom: 'South Gallery Walkway',
  },
  {
    id: 'witness-04',
    index: 4,
    displayName: 'Arti — The Teaser',
    shortName: 'Arti',
    relationship: 'The Teaser',
    modelUrl: '/models/characters/witness_04.glb',
    accentColor: '#7189b2',
    jacketColorName: 'Slate Periwinkle',
    accessoryLabel: 'Headphones',
    personality:
      'Playful teaser who brings up temple embarrassment, phantom breakfasts, and dramatic threats.',
    voiceRecording: {
      assetPath: '/audio/witnesses/arti.mp3',
      durationSec: 35,
      durationLabel: '0:35',
      format: 'mp3',
    },
    captionSegments: [
      {
        id: 'w4-01',
        startTimeSec: 0,
        endTimeSec: 4,
        timeLabel: '0:00–0:04',
        text: 'Look detective, I have some interesting story about her.',
      },
      {
        id: 'w4-02',
        startTimeSec: 4,
        endTimeSec: 12,
        timeLabel: '0:04–0:12',
        text: 'I still remember when we went to the temple and her nail paint was in such a bad state that she got so embarrassed.',
      },
      {
        id: 'w4-03',
        startTimeSec: 12,
        endTimeSec: 15,
        timeLabel: '0:12–0:15',
        text: 'And honestly, I still tease her about it.',
      },
      {
        id: 'w4-04',
        startTimeSec: 15,
        endTimeSec: 23,
        timeLabel: '0:15–0:23',
        text: 'She also has this bad habit of promising that she will wake up early in the morning to go for breakfast, but that morning never came.',
      },
      {
        id: 'w4-05',
        startTimeSec: 23,
        endTimeSec: 29,
        timeLabel: '0:23–0:29',
        text: "And whenever I tease her, all I hear is, 'Chaante maar doongi.'",
      },
      {
        id: 'w4-06',
        startTimeSec: 29,
        endTimeSec: 35,
        timeLabel: '0:29–0:35',
        text: "So detective, I think you should know that she's not as innocent as she looks.",
      },
    ],
    evidenceSummary:
      'Temple visit nail-paint embarrassment, promised early-morning breakfast that never arrived, and catching phrases like "Chaante maar doongi."',
    evidenceClue:
      'Temple & Breakfast Joke Clue (Arti): Chipped nail paint at the temple, unkept early breakfast promises, and warning "Chaante maar doongi" when teased.',
    scrapbookConnectionTitle: 'Scrapbook Ch. IV — Temple Visit & Breakfast Running Joke',
    associatedScrapbookPageId: 'page-04',
    associatedBoardCardId: 'card-w4-arti',
    photoUrl: '/images/memories/arti.jpeg',
    position: [-3.4, 0, 5.2],
    rotation: 2.45,
    locationInRoom: 'South-West Lounge Corner',
  },
  {
    id: 'witness-05',
    index: 5,
    displayName: 'Mahi — Secret Keeper',
    shortName: 'Mahi',
    relationship: 'Secret Keeper',
    modelUrl: '/models/characters/witness_02.glb',
    accentColor: '#6f9c91',
    jacketColorName: 'Sage Moss',
    accessoryLabel: 'Detective Beanie',
    personality:
      'Mischievous confidante guarding secret contact names, inside stories, and brand loyalties.',
    voiceRecording: {
      assetPath: '/audio/witnesses/mahi.mp3',
      durationSec: 42,
      durationLabel: '0:42',
      format: 'mp3',
    },
    captionSegments: [
      {
        id: 'w5-01',
        startTimeSec: 0,
        endTimeSec: 6,
        timeLabel: '0:00–0:06',
        text: "Okay, I probably shouldn't be revealing all this, but there are a few things you should know about her.",
      },
      {
        id: 'w5-02',
        startTimeSec: 6,
        endTimeSec: 14,
        timeLabel: '0:06–0:14',
        text: "First of all, she has this weird habit of constantly biting the insides of her cheeks. I don't think she realizes how often she does it.",
      },
      {
        id: 'w5-03',
        startTimeSec: 14,
        endTimeSec: 23,
        timeLabel: '0:14–0:23',
        text: "And secondly, there is a very specific reason why her contact is saved the way it is in my phone. Let's just say there's a story behind that name.",
      },
      {
        id: 'w5-04',
        startTimeSec: 23,
        endTimeSec: 34,
        timeLabel: '0:23–0:34',
        text: "And well, there is also this funny little secret between us involving her, somebody's friend. I think I'll leave that for you to investigate. I don't want to expose her completely, do I?",
      },
      {
        id: 'w5-05',
        startTimeSec: 34,
        endTimeSec: 42,
        timeLabel: '0:34–0:42',
        text: "And one last thing: she is a huge fan of 1+1+1. I think that's enough evidence to put her under investigation.",
      },
    ],
    evidenceSummary:
      'Cheek-biting habit, saved contact name story, secret involving somebody’s friend, and obsession with 1+1+1.',
    evidenceClue:
      'Hidden Information Clue (Mahi): Bites the insides of her cheeks, has a storied saved contact name, keeps a secret involving somebody’s friend, and is a huge fan of 1+1+1.',
    scrapbookConnectionTitle: 'Scrapbook Ch. V — Sealed Contact Note & Inside Habits',
    associatedScrapbookPageId: 'page-05',
    associatedBoardCardId: 'card-w5-mahi',
    photoUrl: '/images/memories/mahi.jpeg',
    position: [-7.5, 0, 0.2],
    rotation: 1.25,
    locationInRoom: 'Beside Witness Desk',
  },
  {
    id: 'witness-06',
    index: 6,
    displayName: 'Kasak — Partner in Crime',
    shortName: 'Kasak',
    relationship: 'Partner in Crime',
    modelUrl: '/models/characters/witness_03.glb',
    accentColor: '#d6a64d',
    jacketColorName: 'Golden Ochre',
    accessoryLabel: 'Round Glasses',
    personality:
      'Unfiltered college accomplice with zero chill about Orry poses, aura farming, and lost items.',
    voiceRecording: {
      assetPath: '/audio/witnesses/kasak.mp3',
      durationSec: 49,
      durationLabel: '0:49',
      format: 'mp3',
    },
    captionSegments: [
      {
        id: 'w6-01',
        startTimeSec: 0,
        endTimeSec: 8,
        timeLabel: '0:00–0:08',
        text: "Okay, so there's this one girl who came to our college thinking that she'll be all mysterious and quiet, but bro, that lasted like one day.",
      },
      {
        id: 'w6-02',
        startTimeSec: 8,
        endTimeSec: 14,
        timeLabel: '0:08–0:14',
        text: 'By day two, her inner Orry had already came out. By day three, her horniness did.',
      },
      {
        id: 'w6-03',
        startTimeSec: 14,
        endTimeSec: 19,
        timeLabel: '0:14–0:19',
        text: 'And on our first outing, she was doing gay Orry poses with like literally everyone.',
      },
      {
        id: 'w6-04',
        startTimeSec: 19,
        endTimeSec: 26,
        timeLabel: '0:19–0:26',
        text: 'Tumhe lagta hai tum aura farming kar rahe ho, toh let me tell you yahan tumhara aura overdose ho raha hai, Chiiii.',
      },
      {
        id: 'w6-05',
        startTimeSec: 26,
        endTimeSec: 34,
        timeLabel: '0:26–0:34',
        text: "And then there was her obsession with that 10th-standard guy. No cap, bro, I still don't get it.",
      },
      {
        id: 'w6-06',
        startTimeSec: 35,
        endTimeSec: 41,
        timeLabel: '0:35–0:41',
        text: "Also, she's the one who literally thinks she lost something when it's literally right next to her.",
      },
      {
        id: 'w6-07',
        startTimeSec: 41,
        endTimeSec: 49,
        timeLabel: '0:41–0:49',
        text: "She'll search the whole room, but somehow never look at the one place where it actually is.",
      },
    ],
    evidenceSummary:
      'College arrival turning from quiet into inner-Orry poses, "aura overdose" Hinglish quote, 10th-standard guy story, and losing items placed right beside her.',
    evidenceClue:
      'Lost Objects & College Clue (Kasak): Dropped the "mysterious" act by day two with Orry poses, aura-farming quotes, and searches the whole room for things right beside her.',
    scrapbookConnectionTitle: 'Scrapbook Ch. VI — College Outing & Lost Objects Habit',
    associatedScrapbookPageId: 'page-06',
    associatedBoardCardId: 'card-w6-kasak',
    photoUrl: '/images/memories/kasak.jpeg',
    position: [-3.2, 0, 1.4],
    rotation: -0.65,
    locationInRoom: 'Center-West Rug Edge',
  },
];

export const INVESTIGATION_ROOM_OBSTACLES: RoomObstacle[] = [
  // Area A: Witness Desk & Chair Behind It (merged so player & companion cannot wedge in-between)
  { id: 'witness-desk', kind: 'box', minX: -7.4, maxX: -3.6, minZ: -4.6, maxZ: -1.5 },

  // Area B: Scrapbook Reading Table & Armchair
  { id: 'scrapbook-table', kind: 'circle', x: 6.0, z: 3.0, radius: 1.35 },
  { id: 'scrapbook-chair', kind: 'circle', x: 7.8, z: 3.0, radius: 0.7 },

  // Area C: North Wall Credenza beneath Evidence Board
  { id: 'board-credenza', kind: 'box', minX: -0.7, maxX: 4.3, minZ: -8.3, maxZ: -6.9 },

  // Cozy Lounge Furniture
  { id: 'reading-sofa', kind: 'box', minX: -7.6, maxX: -4.8, minZ: 4.0, maxZ: 5.5 },
  { id: 'coffee-cart', kind: 'box', minX: 2.8, maxX: 4.4, minZ: 5.8, maxZ: 7.0 },
  { id: 'nw-bookshelf', kind: 'box', minX: -9.5, maxX: -8.3, minZ: -7.8, maxZ: -3.8 },
  { id: 'ne-cabinet', kind: 'box', minX: 8.2, maxX: 9.5, minZ: -7.8, maxZ: -4.2 },

  // Structural Pillar
  { id: 'east-pillar', kind: 'circle', x: 4.5, z: -1.8, radius: 0.55 },

  // All 6 Witness NPCs (Mystery Man companion moves dynamically with real-time separation)
  ...WITNESS_NPCS.map((w) => ({
    id: w.id,
    kind: 'circle' as const,
    x: w.position[0],
    z: w.position[2],
    radius: 0.55,
  })),
];

export const SCRAPBOOK_BOOK_PAGES: ScrapbookPageEntry[] = [
  {
    id: 'page-01',
    pageNumber: 1,
    chapterTitle: 'Chapter I — Personal Habits & Morning Joke',
    photoLabel: '[Five More Minutes & Morning Alarm]',
    photoTint: '#e9dff0',
    imageUrl: '/images/memories/page-1.jpeg',
    captionPlaceholder: '["Claims to be an early riser..."]',
    handwrittenNote:
      'Field note margin: Blowing on her nails whenever nervous, pinching people for fun, and flying right back to bed five minutes after waking up.',
    dateLabel: 'Page 1 of 6',
    revealsClueId: 'card-sb-habits',
    clueTitle: 'Scrapbook Clue: Habits & Early-Riser Joke',
    clueSummary: 'Grouped notes on nervous nail-blowing, pinching, and five-minute sleep tantrums (matching Pragati).',
    relatedWitnessId: 'witness-01',
  },
  {
    id: 'page-02',
    pageNumber: 2,
    chapterTitle: 'Chapter II — "Mango Dolly" & Personality',
    photoLabel: '["Mango Dolly" Candid Smile & Dance]',
    photoTint: '#f5d6b8',
    imageUrl: '/images/memories/page-2.jpeg',
    captionPlaceholder: '["Mango Dolly — running because she\'s already late"]',
    handwrittenNote:
      'Pinned above the nickname "Mango Dolly": Laugh heard from miles away, expressive face, crazy acting skills, and always proving she actually has rhythm.',
    dateLabel: 'Page 2 of 6',
    revealsClueId: 'card-sb-mangodolly',
    clueTitle: 'Scrapbook Clue: Nickname "Mango Dolly"',
    clueSummary: 'Nickname, dancing rhythm, trademark laugh, acting skills, and running late (matching Sakshi).',
    relatedWitnessId: 'witness-02',
  },
  {
    id: 'page-03',
    pageNumber: 3,
    chapterTitle: 'Chapter III — Meaningful Support & Trio',
    photoLabel: '[The Three of Us Together]',
    photoTint: '#f2d8e0',
    imageUrl: '/images/memories/page-3.jpeg',
    captionPlaceholder: '["Always standing by people during difficult times(Pengu is mine)"]',
    handwrittenNote:
      'Kept safely with gratitude: The three of us spending time together, especially with her baby—and even going behind a friend’s crush.',
    dateLabel: 'Page 3 of 6',
    revealsClueId: 'card-sb-support',
    clueTitle: 'Scrapbook Clue: Emotional Support & Trio',
    clueSummary: 'Loyalty during difficult times and cherished three-of-us keepsake moments (matching Nivedya).',
    relatedWitnessId: 'witness-03',
  },
  {
    id: 'page-04',
    pageNumber: 4,
    chapterTitle: 'Chapter IV — Temple Visit & Breakfast Pact',
    photoLabel: '[Temple Steps & Chipped Nail Paint]',
    photoTint: '#d8e3f0',
    imageUrl: '/images/memories/page-4.jpeg',
    captionPlaceholder: '["Chaante maar doongi."]',
    handwrittenNote:
      'Temple memory scribbled in ink: Embarrassing nail paint at the temple, endless promises to wake up for early breakfast that never happened, and one classic warning when teased.',
    dateLabel: 'Page 4 of 6',
    relatedWitnessId: 'witness-04',
  },
  {
    id: 'page-05',
    pageNumber: 5,
    chapterTitle: 'Chapter V — Sealed Contact & 1+1+1 Clues',
    photoLabel: '[Saved Phone Contact & Secret Note]',
    photoTint: '#d8e8d4',
    imageUrl: '/images/memories/page-5.jpeg',
    captionPlaceholder: '["There\'s a story behind that saved name"]',
    handwrittenNote:
      'Tucked behind a folded note: Constantly biting the insides of her cheeks, a hidden contact-name story, a secret involving somebody’s friend, and 1+1+1.',
    dateLabel: 'Page 5 of 6',
    revealsClueId: 'card-sb-secrets',
    clueTitle: 'Scrapbook Clue: Hidden Info & Cheek Biting',
    clueSummary: 'Saved contact story, cheek-biting habit, somebody’s friend secret, and 1+1+1 note (matching Mahi).',
    relatedWitnessId: 'witness-05',
  },
  {
    id: 'page-06',
    pageNumber: 6,
    chapterTitle: 'Chapter VI — College Outing & Lost Objects',
    photoLabel: '[First College Outing & Searching the Room]',
    photoTint: '#f7dfba',
    imageUrl: '/images/memories/page-6.jpeg',
    captionPlaceholder: '["Day one quiet... day two inner Orry"]',
    handwrittenNote:
      'Sticker beside the college note: "Aura overdose ho raha hai, Chiiii." Still searches the entire room while the lost item sits right beside her.',
    dateLabel: 'Page 6 of 6',
    revealsClueId: 'card-sb-college',
    clueTitle: 'Scrapbook Clue: Orry Energy & Lost Items',
    clueSummary: 'College personality reveal, aura-farming quote, and losing objects placed right beside her (matching Kasak).',
    relatedWitnessId: 'witness-06',
  },
];

export const EVIDENCE_BOARD_CARDS: EvidenceBoardCard[] = [
  // Top Row: 6 Witness Cards (each unlocked by interviewing that witness)
  {
    id: 'card-w1-pragati',
    title: 'Pragati: Habits & Sleep',
    category: 'witness',
    summary: 'Blows on nails when nervous, pinches randomly, and flies back into bed 5 mins after rising.',
    sourceLabel: 'Witness 01 — Pragati',
    unlockRequirement: {
      type: 'witness',
      targetId: 'witness-01',
      hint: 'Interview Pragati (Near Evidence Board Wall) to unlock.',
    },
    boardPos: { x: 14, y: 18 },
    pinColor: '#9878a8',
  },
  {
    id: 'card-w2-sakshi',
    title: 'Sakshi: Mango Dolly',
    category: 'witness',
    summary: 'Nickname "Mango Dolly"—dances on beat, loud laugh, acting skills, and always running late.',
    sourceLabel: 'Witness 02 — Sakshi',
    unlockRequirement: {
      type: 'witness',
      targetId: 'witness-02',
      hint: 'Interview Sakshi (North-West Bookshelf) to unlock.',
    },
    boardPos: { x: 38, y: 18 },
    pinColor: '#c96c5d',
  },
  {
    id: 'card-w3-nivedya',
    title: 'Nivedya: Support & Trio',
    category: 'witness',
    summary: 'Stands by people in hard times; memories of the three of them (and going behind her crush).',
    sourceLabel: 'Witness 03 — Nivedya',
    unlockRequirement: {
      type: 'witness',
      targetId: 'witness-03',
      hint: 'Interview Nivedya (South Gallery Walkway) to unlock.',
    },
    boardPos: { x: 62, y: 18 },
    pinColor: '#b86e83',
  },
  {
    id: 'card-w4-arti',
    title: 'Arti: Temple & Breakfast',
    category: 'witness',
    summary: 'Temple nail-paint teasing, unkept morning breakfasts, and "Chaante maar doongi."',
    sourceLabel: 'Witness 04 — Arti',
    unlockRequirement: {
      type: 'witness',
      targetId: 'witness-04',
      hint: 'Interview Arti (SW Lounge Corner) to unlock.',
    },
    boardPos: { x: 86, y: 18 },
    pinColor: '#7189b2',
  },
  {
    id: 'card-w5-mahi',
    title: 'Mahi: Contact & Secrets',
    category: 'witness',
    summary: 'Bites inside of cheeks, storied phone contact name, somebody’s friend secret, and 1+1+1.',
    sourceLabel: 'Witness 05 — Mahi',
    unlockRequirement: {
      type: 'witness',
      targetId: 'witness-05',
      hint: 'Interview Mahi (Beside Witness Desk) to unlock.',
    },
    boardPos: { x: 14, y: 82 },
    pinColor: '#6f9c91',
  },
  {
    id: 'card-w6-kasak',
    title: 'Kasak: Orry & Lost Items',
    category: 'witness',
    summary: 'College inner-Orry poses, aura-farming quote, 10th-std guy story, and losing things nearby.',
    sourceLabel: 'Witness 06 — Kasak',
    unlockRequirement: {
      type: 'witness',
      targetId: 'witness-06',
      hint: 'Interview Kasak (Center-West Rug) to unlock.',
    },
    boardPos: { x: 62, y: 82 },
    pinColor: '#d6a64d',
  },

  // Bottom Row: 6 Matching Scrapbook & Case Cards
  {
    id: 'card-sb-habits',
    title: 'Album Ch. I: Daily Habits',
    category: 'scrapbook',
    summary: 'Notes on nervous nail-blowing, pinching, and jumping back to bed right after waking.',
    sourceLabel: 'Scrapbook (Page 1)',
    unlockRequirement: {
      type: 'scrapbook',
      targetId: 'page-01',
      hint: 'Read Page 1 in the Scrapbook Table to unlock.',
    },
    boardPos: { x: 14, y: 50 },
    pinColor: '#d4af37',
  },
  {
    id: 'card-sb-mangodolly',
    title: 'Album Ch. II: Mango Dolly',
    category: 'scrapbook',
    summary: 'Personal nickname "Mango Dolly", wild acting, dance beats, and iconic late arrivals.',
    sourceLabel: 'Scrapbook (Page 2)',
    unlockRequirement: {
      type: 'scrapbook',
      targetId: 'page-02',
      hint: 'Read Page 2 in the Scrapbook Table to unlock.',
    },
    boardPos: { x: 38, y: 50 },
    pinColor: '#d4af37',
  },
  {
    id: 'card-sb-support',
    title: 'Album Ch. III: Three of Us',
    category: 'scrapbook',
    summary: 'Saved gratitude note on difficult times, trio memories, and her baby.',
    sourceLabel: 'Scrapbook (Page 3)',
    unlockRequirement: {
      type: 'scrapbook',
      targetId: 'page-03',
      hint: 'Read Page 3 in the Scrapbook Table to unlock.',
    },
    boardPos: { x: 62, y: 50 },
    pinColor: '#d4af37',
  },
  {
    id: 'card-photo-temple',
    title: 'Case Note: Temple & Mornings',
    category: 'photo',
    summary: 'Temple nail-paint embarrassment, failed 7 AM breakfasts, and "Chaante maar doongi."',
    sourceLabel: 'Case Folder Note',
    unlockRequirement: { type: 'always', hint: 'Available on the board.' },
    boardPos: { x: 86, y: 50 },
    pinColor: '#d98a8c',
  },
  {
    id: 'card-sb-secrets',
    title: 'Album Ch. V: Hidden Contact',
    category: 'scrapbook',
    summary: 'Cheek-biting tic, secret contact name in phone, and 1+1+1 clue.',
    sourceLabel: 'Scrapbook (Page 5)',
    unlockRequirement: {
      type: 'scrapbook',
      targetId: 'page-05',
      hint: 'Read Page 5 in the Scrapbook Table to unlock.',
    },
    boardPos: { x: 38, y: 82 },
    pinColor: '#d4af37',
  },
  {
    id: 'card-sb-college',
    title: 'Album Ch. VI: Aura & Search',
    category: 'location',
    summary: 'College Orry poses, "aura overdose" line, and searching rooms for things next to her.',
    sourceLabel: 'Scrapbook (Page 6)',
    unlockRequirement: {
      type: 'scrapbook',
      targetId: 'page-06',
      hint: 'Read Page 6 in the Scrapbook Table to unlock.',
    },
    boardPos: { x: 86, y: 82 },
    pinColor: '#4f772d',
  },
];

export const EVIDENCE_CONNECTION_RULES: EvidenceConnectionRule[] = [
  {
    id: 'conn-pragati',
    cardA: 'card-w1-pragati',
    cardB: 'card-sb-habits',
    deductionTitle: 'Deduction 1: Personal Habits & Early-Riser Joke',
    deductionText:
      'Nail-blowing when nervous, random pinching, and jumping back to bed five minutes after "waking up early" match Pragati’s notes.',
  },
  {
    id: 'conn-sakshi',
    cardA: 'card-w2-sakshi',
    cardB: 'card-sb-mangodolly',
    deductionTitle: 'Deduction 2: "Mango Dolly" & Stage Personality',
    deductionText:
      'Sakshi’s clue "Mango Dolly", wild acting skills, unmistakable laugh, and always running late match Scrapbook Chapter II.',
  },
  {
    id: 'conn-nivedya',
    cardA: 'card-w3-nivedya',
    cardB: 'card-sb-support',
    deductionTitle: 'Deduction 3: Meaningful Support & Trio Memories',
    deductionText:
      'Standing by friends in tough times, the three-of-us memories with her baby, and going behind Nivedya’s crush align with Chapter III.',
  },
  {
    id: 'conn-arti',
    cardA: 'card-w4-arti',
    cardB: 'card-photo-temple',
    deductionTitle: 'Deduction 4: Temple Nail Paint & "Chaante maar doongi"',
    deductionText:
      'The temple nail-paint story, promised breakfasts that never came, and her classic comeback match Arti’s case note.',
  },
  {
    id: 'conn-mahi',
    cardA: 'card-w5-mahi',
    cardB: 'card-sb-secrets',
    deductionTitle: 'Deduction 5: Hidden Contact Name & Cheek Biting',
    deductionText:
      'Cheek biting, that mysterious phone contact name, somebody’s friend secret, and 1+1+1 link to Mahi’s sealed entry.',
  },
  {
    id: 'conn-kasak',
    cardA: 'card-w6-kasak',
    cardB: 'card-sb-college',
    deductionTitle: 'Deduction 6: College Orry & Lost Things Beside Her',
    deductionText:
      'Inner-Orry college outings, the aura-farming quote, and losing items right next to her match Scrapbook Chapter VI.',
  },
];

export const CAR_JOURNEY_DIALOGUE: { speaker: string; line: string }[] = [
  {
    speaker: 'Partner',
    line: "Quite a case today, wasn't it? Six witnesses and not a single one looked worried.",
  },
  {
    speaker: 'Partner',
    line: "Have you noticed how oddly specific their clues were? That pink coat, the old photos, the hidden letter...",
  },
  {
    speaker: 'Partner',
    line: "Truth is, I didn't walk you down that office hallway just to investigate a stranger's disappearance.",
  },
  {
    speaker: 'Partner',
    line: "Look up ahead—the sunset over Scenic Overlook. We're here.",
  },
];

export const IDENTITY_REVEAL_DIALOGUE: { speaker: string; line: string }[] = [
  {
    speaker: 'Partner',
    line: "Take one more look at all the clues we gathered today, Detective.",
  },
  {
    speaker: 'Partner',
    line: "The shared memories. The hidden letter. The coastal road. And the bright pink coat you're wearing right now.",
  },
  {
    speaker: 'Partner',
    line: "None of your friends were reporting someone missing...",
  },
  {
    speaker: 'Partner',
    line: "They were describing YOU. Happy Birthday—the extraordinary girl everyone's celebrating is you.",
  },
];

export const PROPOSAL_INTRO_DIALOGUE: string[] = [
  "Well... detective. I think we've spent enough time looking for missing people.",
  "There's actually one more question I wanted to ask you.",
  "Would you like to be my girlfriend?",
];

export const DATE_SCENE_DIALOGUE: { speaker: string; line: string }[] = [
  {
    speaker: 'Colleague',
    line: "Case closed. And officially my favorite twist ending ever.",
  },
  {
    speaker: 'Colleague',
    line: "Come sit with me—the candles are lit, and the ocean sunset is all ours.",
  },
  {
    speaker: 'Colleague',
    line: "Wait, hold that smile! Let's take a picture so we never forget today.",
  },
];

export const DATE_BIRTHDAY_LETTER = {
  title: 'To My Favorite Detective',
  salutation: 'Happy Birthday,',
  paragraphs: [
    "Hello Birthday Girl, how was the experience?? i tried my best but will accept the criticism... Anyways, i hope you liked this little game i just wanted to say thank you for being in my life... wherever i am now, it is all because of you.",
    "You have always pushed me for all the good and crazy things, always supported my dumb decisions, you have been my best and biggest support system and an absolute goddess with cute little tantrums to be around with.... Your cute little nakhre i love, your eyes, your killer smile, your daant... uhhhh i can't stop....",
    "You are the craziest, most beautiful girl i have ever met...  Anddd i'm so lucky to be yours, and i hope that we will be each others for iterninty.... Don't worry it is just a short time before you get a job and have all the fun... i know this is a tough time, but always remember when a roller coaster goes down, it goes down so that it can go back up!!!!",
  ],
  signOff: 'Always yours, Saga',
};

export const DATE_GALLERY_PLACEHOLDERS = [
  {
    id: 'date-photo-1',
    title: 'First Date at Scenic Overlook',
    caption: '[Sunset Polaroid captured right after saying YES!]',
    tint: '#f6d5b0',
    imageUrl: '/images/memories/date-photo-1.jpeg',
    tag: 'JUST CAPTURED',
  },
  {
    id: 'date-photo-2',
    title: 'Favorite Shared Memory',
    caption: '[Isnt it obvious]',
    tint: '#f2c8cc',
    imageUrl: '/images/memories/date-photo-2.jpeg',
    tag: 'MEMORY ARCHIVE',
  },
  {
    id: 'date-photo-3',
    title: 'The Ishu Effect',
    caption: '[a photo of You]',
    tint: '#d9e5d6',
    imageUrl: '/images/memories/date-photo-3.webp',
    tag: 'KEEPSAKE',
  },
];
