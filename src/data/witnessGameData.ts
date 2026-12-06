import type {
  EvidenceBoardCard,
  EvidenceConnectionRule,
  MysteryRecordingData,
  RoomBounds,
  RoomObstacle,
  ScrapbookPageEntry,
  WitnessData,
} from '../types/game';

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
    displayName: 'Sakshi — Keeper of Memories',
    shortName: 'Sakshi',
    relationship: 'Keeper of Memories',
    modelUrl: '/models/characters/witness_01.glb',
    accentColor: '#c96c5d',
    jacketColorName: 'Coral Terracotta',
    accessoryLabel: 'Warm Scarf',
    personality:
      'Sentimental, gentle, and keeps every meaningful moment tucked carefully in an old keepsake box.',
    introDialogue:
      "Detective! Come here for a second—when I heard we were tracing her steps, I pulled out the oldest photo I carry.",
    dialogueLines: [
      "Look closely at this old photograph. It was taken by a quiet stone wall when the late-afternoon light turned warm and amber.",
      "She was wearing that bright, unmistakable smile—the one she always gets right before turning an ordinary walk into a core memory.",
      "Honestly, I don't think that girl disappeared from anyone's life at all. Every single person she cares about is thinking of her right now.",
    ],
    personalMemory:
      '[Old Photograph Placeholder — Sakshi]: Captured a favorite golden-hour moment together that neither of them ever wanted to forget.',
    evidenceClue:
      'Sakshi holds onto an old golden-hour photograph of her smiling near a quiet stone wall—matching Album Chapter I.',
    optionalVoiceNote: {
      title: 'Voice Note 01 — Sakshi (Keepsake Box)',
      duration: '0:16',
      audioUrl: '/audio/witnesses/sakshi-voice-note.mp3',
      speakerCue: 'Sakshi speaking softly over fluttering photo sleeves',
      transcript:
        '"I keep this old picture safe because she taught all of us that small moments are the ones worth holding onto forever."',
    },
    associatedScrapbookPageId: 'page-01',
    associatedBoardCardId: 'card-w1-sakshi',
    position: [-6.8, 0, -5.2],
    rotation: 0.55,
    locationInRoom: 'Near North-West Bookshelf',
  },
  {
    id: 'witness-02',
    index: 2,
    displayName: 'Mahi — Secret Keeper',
    shortName: 'Mahi',
    relationship: 'Secret Keeper',
    modelUrl: '/models/characters/witness_02.glb',
    accentColor: '#6f9c91',
    jacketColorName: 'Sage Moss',
    accessoryLabel: 'Detective Beanie',
    personality:
      'Quietly observant, mischievous about surprises, and trusted with every unspoken secret.',
    introDialogue:
      "Speak softly, Detective... someone asked me to safeguard a folded envelope until the right person started asking questions.",
    dialogueLines: [
      "Before anyone panicked about a 'missing person,' there was a hidden letter—two familiar sets of initials, folded neat and tied with twine.",
      "Whoever wrote it knew her habits down to the last detail: how she reads every postscript twice and keeps handwritten notes tucked inside books.",
      "Read the scrapbook note on the table across the room. The paper and ink match the exact same secret letter she never expected to find.",
    ],
    personalMemory:
      '[Hidden Letter Placeholder — Mahi]: Kept a heartfelt secret folded safely away until every clue led her to open it.',
    evidenceClue:
      'Mahi guarded a hidden folded letter tied with twine—written in the same familiar hand found inside Scrapbook Chapter II.',
    optionalVoiceNote: {
      title: 'Voice Note 02 — Mahi (Whispered Memo)',
      duration: '0:14',
      audioUrl: '/audio/witnesses/mahi-voice-note.mp3',
      speakerCue: 'Mahi tapping a folded envelope against the desk',
      transcript:
        '"I promised not to spill a single word until you followed the trail yourself. Keep checking the pages—her clue is waiting."',
    },
    associatedScrapbookPageId: 'page-02',
    associatedBoardCardId: 'card-w2-mahi',
    position: [-7.5, 0, 0.2],
    rotation: 1.25,
    locationInRoom: 'Beside Witness Desk',
  },
  {
    id: 'witness-03',
    index: 3,
    displayName: 'Kasak — Partner in Crime',
    shortName: 'Kasak',
    relationship: 'Partner in Crime',
    modelUrl: '/models/characters/witness_03.glb',
    accentColor: '#d6a64d',
    jacketColorName: 'Golden Ochre',
    accessoryLabel: 'Round Glasses',
    personality:
      'Spontaneous, adventurous, always ready for a late-afternoon detour and candid laughter.',
    introDialogue:
      "About time you got here, Detective! I was just looking at the photo from our last chaotic road detour.",
    dialogueLines: [
      "Look at this adventure photograph—she insisted on taking the winding cliff road just to chase the evening breeze.",
      "Anyone trying to trace the missing girl only needs to follow where her laughter echoes loudest: open roads, loud playlists, and salt air.",
      "That stretch of coast in my snapshot looks awfully familiar to the sketched route pinned inside the scrapbook, doesn't it?",
    ],
    personalMemory:
      '[Adventure Photo Placeholder — Kasak]: Turned a sudden wrong turn down the coastal highway into their favorite evening story.',
    evidenceClue:
      'Kasak shared an adventure photograph along the coastal road matching the hand-drawn cliffside detour in Scrapbook Chapter III.',
    optionalVoiceNote: {
      title: 'Voice Note 03 — Kasak (Roadside Clip)',
      duration: '0:15',
      audioUrl: '/audio/witnesses/kasak-voice-note.mp3',
      speakerCue: 'Wind and distant ocean waves behind Kasak laughing',
      transcript:
        '"If she ever says let us take the scenic route by the cliffs, say yes immediately—you always end up with the best sunset photo!"',
    },
    associatedScrapbookPageId: 'page-03',
    associatedBoardCardId: 'card-w3-kasak',
    position: [-3.2, 0, 1.4],
    rotation: -0.65,
    locationInRoom: 'Center-West Rug Edge',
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
      'Witty, teasing, can spot an inside joke from across the room and cannot resist a knowing grin.',
    introDialogue:
      "Well, well—look who finally walked in wearing the exact pink investigator jacket from our group chat jokes!",
    dialogueLines: [
      "Wait, let me read the report description out loud: dramatic focus, iced coffee nearby, tiny star doodles in margins, and a pink detective coat.",
      "I brought this little stamped keepsake—our running inside joke that if you give her a mystery, she will solve it in five minutes flat.",
      "Honestly, Detective... take one good look at the Archive Photo on the corkboard and tell me that silhouette doesn't look familiar.",
    ],
    personalMemory:
      '[Inside Joke Placeholder — Arti]: Still teases her endlessly about doodling little stars on serious notes and pretending not to notice obvious hints.',
    evidenceClue:
      'Arti teased the Detective with an inside-joke keepsake matching the Archive Photo silhouette in pink detective attire.',
    optionalVoiceNote: {
      title: 'Voice Note 04 — Arti (Teasing Voice Memo)',
      duration: '0:13',
      audioUrl: '/audio/witnesses/arti-voice-note.mp3',
      speakerCue: 'Arti stifling a laugh into the mic',
      transcript:
        '"Hold on—how is she investigating a case when every clue literally describes her own jacket, coffee order, and terrible pun jokes?!"',
    },
    associatedScrapbookPageId: 'page-04',
    associatedBoardCardId: 'card-w4-arti',
    position: [-3.4, 0, 5.2],
    rotation: 2.45,
    locationInRoom: 'South-West Lounge Corner',
  },
  {
    id: 'witness-05',
    index: 5,
    displayName: 'Nivedya — Emotional Witness',
    shortName: 'Nivedya',
    relationship: 'Emotional Witness',
    modelUrl: '/models/characters/witness_05.glb',
    accentColor: '#b86e83',
    jacketColorName: 'Rosewood Plum',
    accessoryLabel: 'Satchel Bag',
    personality:
      'Warm-hearted, deeply empathetic, notices every quiet kindness that others overlook.',
    introDialogue:
      "You're doing wonderfully, Detective. Just promise me you'll listen closely to what this memory really means.",
    dialogueLines: [
      "People kept asking where she went, but when I remember her, all I think about is how safe and seen she makes the people she loves feel.",
      "There was one quiet evening when she stood with someone who listens to her every pause—someone who remembers even the smallest things she loves.",
      "Look at how carefully your partner keeps pace with you around this room today. That same care is written right into Scrapbook Chapter V.",
    ],
    personalMemory:
      '[Emotional Memory Placeholder — Nivedya]: Remembers a quiet heart-to-heart conversation where it became obvious how deeply cherished she truly is.',
    evidenceClue:
      'Nivedya recalled an emotional memory of quiet, steadfast care—mirrored directly in Scrapbook Chapter V.',
    optionalVoiceNote: {
      title: 'Voice Note 05 — Nivedya (Heartfelt Note)',
      duration: '0:18',
      audioUrl: '/audio/witnesses/nivedya-voice-note.mp3',
      speakerCue: 'Nivedya speaking warmly over a calm room hush',
      transcript:
        '"Someone who pays this much attention to every tiny detail you love has been waiting a long time to show you why you matter."',
    },
    associatedScrapbookPageId: 'page-05',
    associatedBoardCardId: 'card-w5-nivedya',
    position: [1.2, 0, 4.6],
    rotation: 2.85,
    locationInRoom: 'South Gallery Walkway',
  },
  {
    id: 'witness-06',
    index: 6,
    displayName: 'Pragati — The Observer',
    shortName: 'Pragati',
    relationship: 'The Observer',
    modelUrl: '/models/characters/witness_06.glb',
    accentColor: '#9878a8',
    jacketColorName: 'Lavender Tweed',
    accessoryLabel: 'Detective Cap',
    personality:
      'Crisp, sharp-eyed observer who connects timeline details, places, and evening light into a single map.',
    introDialogue:
      "I checked every timestamp and coastline angle before you arrived, Detective—this location photo locks down the final piece.",
    dialogueLines: [
      "Notice the stone railing, warm lanterns, and layered cliffs facing the open sea? That is the exact scenic overlook where the sky turns rose and lavender at dusk.",
      "Every piece of evidence from Sakshi, Mahi, Kasak, Arti, and Nivedya points up the coastal ridge to that exact terrace before sundown.",
      "Check the final page of the scrapbook and pin all six connections on the Evidence Board—once every link clicks, talk to the partner right beside you.",
    ],
    personalMemory:
      '[Location Photo Placeholder — Pragati]: Documented the stone terrace overlooking the sea where warm lantern light meets the sunset horizon.',
    evidenceClue:
      'Pragati provided a sunset location photograph of the seaside terrace—matching the scenic overlook circle in Scrapbook Chapter VI.',
    optionalVoiceNote: {
      title: 'Voice Note 06 — Pragati (Field Observation)',
      duration: '0:15',
      audioUrl: '/audio/witnesses/pragati-voice-note.mp3',
      speakerCue: 'Pragati flipping field notes cleanly',
      transcript:
        '"All six threads converge at the seaside overlook just before sunset. Finish linking the corkboard and let your partner lead the drive."',
    },
    associatedScrapbookPageId: 'page-06',
    associatedBoardCardId: 'card-w6-pragati',
    position: [1.8, 0, -3.4],
    rotation: -0.45,
    locationInRoom: 'Near Evidence Board Wall',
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
    chapterTitle: 'Chapter I — Old Golden-Hour Photograph',
    photoLabel: '[Old Photograph Placeholder: Warm Dusk by a Stone Wall]',
    photoTint: '#f5d6b8',
    captionPlaceholder: '[Caption Placeholder: An old snapshot kept safe since day one]',
    handwrittenNote:
      'Tucked behind the photo corner in neat ink: "She always makes ordinary afternoons glow like golden hour."',
    dateLabel: 'Page 1 of 6',
    revealsClueId: 'card-sb-oldphoto',
    clueTitle: 'Scrapbook Clue: Old Keepsake Photo',
    clueSummary: 'Golden-hour stone wall photograph matching Sakshi’s memory.',
    relatedWitnessId: 'witness-01',
  },
  {
    id: 'page-02',
    pageNumber: 2,
    chapterTitle: 'Chapter II — Folded Secret Envelope',
    photoLabel: '[Document Placeholder: Twine-Tied Folded Note]',
    photoTint: '#d8e8d4',
    captionPlaceholder: '[Caption Placeholder: A hidden letter kept until the trail ends]',
    handwrittenNote:
      'Margin note beside the envelope seal: "Do not open until the detective connects every single clue."',
    dateLabel: 'Page 2 of 6',
    revealsClueId: 'card-sb-note',
    clueTitle: 'Scrapbook Clue: Hidden Envelope Seal',
    clueSummary: 'Matching folded letter & twine seal guarded by Mahi.',
    relatedWitnessId: 'witness-02',
  },
  {
    id: 'page-03',
    pageNumber: 3,
    chapterTitle: 'Chapter III — Coastal Adventure Trail',
    photoLabel: '[Adventure Photograph Placeholder: Winding Ocean Highway]',
    photoTint: '#f4c7a1',
    captionPlaceholder: '[Caption Placeholder: Wind, laughter, and the coastal road detour]',
    handwrittenNote:
      'Red dashed trail down the cliffside: "She loves turning coastal wrong turns into the best evening adventures."',
    dateLabel: 'Page 3 of 6',
    revealsClueId: 'card-sb-adventure',
    clueTitle: 'Scrapbook Clue: Coastal Adventure Detour',
    clueSummary: 'Snapshot of the winding cliff road described by Kasak.',
    relatedWitnessId: 'witness-03',
  },
  {
    id: 'page-04',
    pageNumber: 4,
    chapterTitle: 'Chapter IV — Star Doodles & Pink Coat',
    photoLabel: '[Keepsake Placeholder: Sketchbook Margin & Coffee Stamp]',
    photoTint: '#f3d3da',
    captionPlaceholder: '[Caption Placeholder: Little five-pointed stars & investigator humor]',
    handwrittenNote:
      'Wait... tiny 5-pointed margin stars, an iced latte ring, and a pink coat sleeve in the corner of the Polaroid?!',
    dateLabel: 'Page 4 of 6',
    relatedWitnessId: 'witness-04',
  },
  {
    id: 'page-05',
    pageNumber: 5,
    chapterTitle: 'Chapter V — Quiet Moments Remembered',
    photoLabel: '[Emotional Memory Placeholder: Two Silhouettes in Dusk Light]',
    photoTint: '#e5d4eb',
    captionPlaceholder: '[Caption Placeholder: Every quiet pause remembered with care]',
    handwrittenNote:
      'Softly underlined at the bottom: "Whoever listens closest to her heart is standing right beside her today."',
    dateLabel: 'Page 5 of 6',
    revealsClueId: 'card-sb-memory',
    clueTitle: 'Scrapbook Clue: Quiet Care Entry',
    clueSummary: 'Handwritten reflection matching Nivedya’s emotional testimony.',
    relatedWitnessId: 'witness-05',
  },
  {
    id: 'page-06',
    pageNumber: 6,
    chapterTitle: 'Chapter VI — The Seaside Overlook',
    photoLabel: '[Location Photograph Placeholder: Cliffside Terrace at Sunset]',
    photoTint: '#f7dfba',
    captionPlaceholder: '[Caption Placeholder: Stone balustrade, lanterns, and sunset waves]',
    handwrittenNote:
      'Circled at dusk in warm gold ink: "SCENIC OVERLOOK TERRACE — Arrive just as the sky turns rose and lavender."',
    dateLabel: 'Page 6 of 6',
    revealsClueId: 'card-sb-overlook',
    clueTitle: 'Scrapbook Clue: Overlook Location Pin',
    clueSummary: 'Seaside terrace location photo confirming Pragati’s timeline.',
    relatedWitnessId: 'witness-06',
  },
];

export const EVIDENCE_BOARD_CARDS: EvidenceBoardCard[] = [
  // Top Row: 6 Witness Cards (each unlocked by interviewing that witness)
  {
    id: 'card-w1-sakshi',
    title: 'Sakshi: Old Photograph',
    category: 'witness',
    summary: 'Golden-hour stone wall snapshot kept safe since the earliest days.',
    sourceLabel: 'Witness 01 — Sakshi',
    unlockRequirement: {
      type: 'witness',
      targetId: 'witness-01',
      hint: 'Interview Sakshi (North-West Bookshelf) to unlock.',
    },
    boardPos: { x: 14, y: 18 },
    pinColor: '#c96c5d',
  },
  {
    id: 'card-w2-mahi',
    title: 'Mahi: Hidden Letter',
    category: 'witness',
    summary: 'Folded twine-tied envelope saved for when every clue connects.',
    sourceLabel: 'Witness 02 — Mahi',
    unlockRequirement: {
      type: 'witness',
      targetId: 'witness-02',
      hint: 'Interview Mahi (Beside Witness Desk) to unlock.',
    },
    boardPos: { x: 38, y: 18 },
    pinColor: '#6f9c91',
  },
  {
    id: 'card-w3-kasak',
    title: 'Kasak: Adventure Photo',
    category: 'witness',
    summary: 'Open-road coastal snapshot filled with sunset wind and laughter.',
    sourceLabel: 'Witness 03 — Kasak',
    unlockRequirement: {
      type: 'witness',
      targetId: 'witness-03',
      hint: 'Interview Kasak (Center-West Rug) to unlock.',
    },
    boardPos: { x: 62, y: 18 },
    pinColor: '#d6a64d',
  },
  {
    id: 'card-w4-arti',
    title: 'Arti: Inside Joke & Coat',
    category: 'witness',
    summary: 'Teases that the "missing girl" wears a pink detective coat and doodles stars.',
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
    id: 'card-w5-nivedya',
    title: 'Nivedya: Emotional Memory',
    category: 'witness',
    summary: 'Quiet moments showing how deeply her partner notices every detail.',
    sourceLabel: 'Witness 05 — Nivedya',
    unlockRequirement: {
      type: 'witness',
      targetId: 'witness-05',
      hint: 'Interview Nivedya (South Walkway) to unlock.',
    },
    boardPos: { x: 14, y: 82 },
    pinColor: '#b86e83',
  },
  {
    id: 'card-w6-pragati',
    title: 'Pragati: Location Photo',
    category: 'witness',
    summary: 'Stone terrace & warm lanterns above the sunset sea.',
    sourceLabel: 'Witness 06 — Pragati',
    unlockRequirement: {
      type: 'witness',
      targetId: 'witness-06',
      hint: 'Interview Pragati (Near Evidence Board) to unlock.',
    },
    boardPos: { x: 62, y: 82 },
    pinColor: '#9878a8',
  },

  // Bottom Row: 6 Matching Scrapbook & Archive Cards
  {
    id: 'card-sb-oldphoto',
    title: 'Album Ch. I: Golden Dusk Wall',
    category: 'scrapbook',
    summary: 'Pressed album print matching Sakshi’s old golden-hour photo.',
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
    id: 'card-sb-note',
    title: 'Album Ch. II: Sealed Note',
    category: 'scrapbook',
    summary: 'Twine-tied envelope waiting for the investigation’s final click.',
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
    id: 'card-sb-adventure',
    title: 'Album Ch. III: Cliff Detour',
    category: 'scrapbook',
    summary: 'Coastline road map matching Kasak’s adventure snapshot.',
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
    id: 'card-photo-mirror',
    title: 'Archive Photo: Pink Investigator',
    category: 'photo',
    summary: 'Case-file photo showing a familiar pink coat and star-doodle notebook.',
    sourceLabel: 'Case Folder Photograph',
    unlockRequirement: { type: 'always', hint: 'Available on the board.' },
    boardPos: { x: 86, y: 50 },
    pinColor: '#d98a8c',
  },
  {
    id: 'card-sb-memory',
    title: 'Album Ch. V: Quiet Promise',
    category: 'scrapbook',
    summary: 'Underlined reflection matching Nivedya’s emotional testimony.',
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
    id: 'card-sb-overlook',
    title: 'Album Ch. VI: Seaside Overlook',
    category: 'location',
    summary: 'Sunset terrace pin matching Pragati’s coastal location photograph.',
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
    id: 'conn-sakshi',
    cardA: 'card-w1-sakshi',
    cardB: 'card-sb-oldphoto',
    deductionTitle: 'Deduction 1: The Old Golden-Hour Photo',
    deductionText:
      'Sakshi’s keepsake snapshot matches Chapter I of the album—someone kept every early memory close.',
  },
  {
    id: 'conn-mahi',
    cardA: 'card-w2-mahi',
    cardB: 'card-sb-note',
    deductionTitle: 'Deduction 2: The Hidden Folded Letter',
    deductionText:
      'Mahi’s secret envelope matches the twine-tied note waiting for this investigation to finish.',
  },
  {
    id: 'conn-kasak',
    cardA: 'card-w3-kasak',
    cardB: 'card-sb-adventure',
    deductionTitle: 'Deduction 3: The Coastal Adventure Route',
    deductionText:
      'Kasak’s sunset highway photo aligns straight down the cliffside road mapped in the scrapbook.',
  },
  {
    id: 'conn-arti',
    cardA: 'card-w4-arti',
    cardB: 'card-photo-mirror',
    deductionTitle: 'Deduction 4: Wait... That Silhouette!',
    deductionText:
      'Pink detective coat, star doodles, iced latte—Arti wasn’t describing a stranger. She was teasing YOU!',
  },
  {
    id: 'conn-nivedya',
    cardA: 'card-w5-nivedya',
    cardB: 'card-sb-memory',
    deductionTitle: 'Deduction 5: Why Your Partner Brought You Here',
    deductionText:
      'Nivedya’s emotional memory points right at the Mystery Man who walked you through every clue.',
  },
  {
    id: 'conn-pragati',
    cardA: 'card-w6-pragati',
    cardB: 'card-sb-overlook',
    deductionTitle: 'Deduction 6: Destination Confirmed — Scenic Overlook',
    deductionText:
      'Pragati’s location photograph pins every witness, photo, and memory to the seaside overlook at sunset!',
  },
];

export const CAR_JOURNEY_DIALOGUE: { speaker: string; line: string }[] = [
  {
    speaker: 'Mystery Man',
    line: "Quite a case today, wasn't it? Six witnesses and not a single one looked worried.",
  },
  {
    speaker: 'Mystery Man',
    line: "Have you noticed how oddly specific their clues were? That pink coat, the old photos, the hidden letter...",
  },
  {
    speaker: 'Mystery Man',
    line: "Truth is, I didn't walk you down that office hallway just to investigate a stranger's disappearance.",
  },
  {
    speaker: 'Mystery Man',
    line: "Look up ahead—the sunset over Scenic Overlook. We're here.",
  },
];

export const IDENTITY_REVEAL_DIALOGUE: { speaker: string; line: string }[] = [
  {
    speaker: 'Mystery Man',
    line: "Take one more look at all the clues we gathered today, Detective.",
  },
  {
    speaker: 'Mystery Man',
    line: "The shared memories. The hidden letter. The coastal road. And the bright pink coat you're wearing right now.",
  },
  {
    speaker: 'Mystery Man',
    line: "None of your friends were reporting someone missing...",
  },
  {
    speaker: 'Mystery Man',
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
    "[Personal Letter Placeholder Paragraph 1]: Thank you for bringing warmth, humor, curiosity, and magic into every single day.",
    "[Personal Letter Placeholder Paragraph 2]: You investigated every clue, talked to every friend, and discovered the truth that everyone already knew—how deeply cherished you are.",
    "[Personal Letter Placeholder Paragraph 3]: Here's to countless sunsets, terrible coffee jokes, spontaneous adventures, and our very first date.",
  ],
  signOff: 'Always yours, [Your Name Placeholder]',
};

export const DATE_GALLERY_PLACEHOLDERS = [
  {
    id: 'date-photo-1',
    title: 'First Date at Scenic Overlook',
    caption: '[Photo Placeholder: Sunset Polaroid captured right after saying YES!]',
    tint: '#f6d5b0',
    tag: 'JUST CAPTURED',
  },
  {
    id: 'date-photo-2',
    title: 'Favorite Shared Memory',
    caption: '[Photo Placeholder: Add your favorite candid photo together here]',
    tint: '#f2c8cc',
    tag: 'MEMORY ARCHIVE',
  },
  {
    id: 'date-photo-3',
    title: 'Coffee & Star Doodles',
    caption: '[Photo Placeholder: Add a cozy café or travel memory photo here]',
    tint: '#d9e5d6',
    tag: 'KEEPSAKE',
  },
];
