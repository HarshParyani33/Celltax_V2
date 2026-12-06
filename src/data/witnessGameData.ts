import type {
  EvidenceBoardCard,
  EvidenceConnectionRule,
  RoomBounds,
  RoomObstacle,
  ScrapbookPageEntry,
  WitnessData,
} from '../types/game';

export const INVESTIGATION_ROOM_BOUNDS: RoomBounds = {
  minX: -9.3,
  maxX: 9.3,
  minZ: -7.8,
  maxZ: 7.8,
};

export const COLLEAGUE_POSITION: [number, number, number] = [-1.6, 0, 4.0];

export const STATION_COORDS = {
  witnessDesk: [-5.5, 0, -2.5] as [number, number, number],
  witnessDeskInteractPoint: [-5.5, 0, -0.9] as [number, number, number],
  scrapbookTable: [6.0, 0, 3.0] as [number, number, number],
  evidenceBoardWall: [1.8, 2.2, -8.2] as [number, number, number],
  evidenceBoardInteractPoint: [1.8, 0, -6.2] as [number, number, number],
};

export const WITNESS_NPCS: WitnessData[] = [
  {
    id: 'witness-01',
    index: 1,
    displayName: 'Friend 01 (Maya Placeholder)',
    shortName: 'The Dramatic One',
    relationship: 'College Bestie & Drama Captain',
    modelUrl: '/models/characters/witness_01.glb',
    accentColor: '#c96c5d',
    jacketColorName: 'Coral Terracotta',
    accessoryLabel: 'Baseball Cap',
    personality: 'Theatrical, expressive, gasps dramatically before laughing.',
    introDialogue:
      "DETECTIVE! Thank goodness you're here — it's an emergency of historic, cinematic proportions!",
    dialogueLines: [
      "Okay, pause for dramatic effect... wait, why do you look strangely familiar in that scarf?",
      "Anyway! The person we're looking for vanished right before sunset, leaving everyone buzzing with excitement.",
      "Every time she walks into a room, she makes the simplest moment feel like a movie finale.",
    ],
    personalMemory:
      "[Memory Placeholder #1]: Always turns ordinary coffee runs into dramatic two-hour storytelling sessions.",
    evidenceClue:
      "Witness 01 notes her unmistakable bright energy and a habit of turning simple days into unforgettable memories.",
    optionalVoiceNote: {
      title: 'Voice Memo #01 — Theatrical Voicemail',
      duration: '0:14',
      transcript:
        '"Call me back immediately!! Wait—actually I just wanted to say I appreciate you, okay bye!!"',
    },
    associatedScrapbookPageId: 'page-01',
    associatedBoardCardId: 'card-w1-energy',
    position: [-7.4, 0, -5.6],
    rotation: 0.65,
    locationInRoom: 'North-West Bookshelf Nook',
  },
  {
    id: 'witness-02',
    index: 2,
    displayName: 'Friend 02 (Clara Placeholder)',
    shortName: 'The Softie',
    relationship: 'Warmhearted Confidante',
    modelUrl: '/models/characters/witness_02.glb',
    accentColor: '#6f9c91',
    jacketColorName: 'Sage Green',
    accessoryLabel: 'Cozy Beanie',
    personality: 'Gentle, sentimental, notices little acts of kindness.',
    introDialogue:
      "Hi Detective... oh, I'm so glad you took this case. Please take good care of our favorite person, okay?",
    dialogueLines: [
      "She has this superpower where she remembers the tiniest detail someone casually mentioned months ago.",
      "Earlier today I spotted fresh wildflowers wrapped near the trailhead — her absolute favorites.",
      "Honestly, anyone who knows her feels gentler just being around her.",
    ],
    personalMemory:
      "[Memory Placeholder #2]: Kept a handwritten note for a friend when they had a rough week.",
    evidenceClue:
      "Witness 02 spotted a fresh wildflower bouquet heading toward the Overlook Trailhead.",
    optionalVoiceNote: {
      title: 'Voice Memo #02 — Gentle Check-in',
      duration: '0:18',
      transcript:
        '"Hey, just reminding you that you deserve all the flowers and warm sunsets today."',
    },
    associatedScrapbookPageId: 'page-04',
    associatedBoardCardId: 'card-w2-flowers',
    position: [7.6, 0, -1.6],
    rotation: -1.6,
    locationInRoom: 'East Window Planter',
  },
  {
    id: 'witness-03',
    index: 3,
    displayName: 'Friend 03 (Sam Placeholder)',
    shortName: 'The Chaos One',
    relationship: 'Late-Night Adventure Partner',
    modelUrl: '/models/characters/witness_03.glb',
    accentColor: '#d6a64d',
    jacketColorName: 'Golden Ochre',
    accessoryLabel: 'Warm Scarf',
    personality: 'Chaotic, hilarious, zero indoor voice, boundless hype.',
    introDialogue:
      "YO DETECTIVE!! Listen, I swear I didn't eat the birthday— uh, I mean the EVIDENCE snacks!!",
    dialogueLines: [
      "Wait, why did my co-conspirator just glare at me? Forget I said snacks!",
      "All I know is we challenged her to race toward Scenic Overlook Ridge and she practically flew uphill!",
      "Also check the Scrapbook on that table over there. Page 7 might have my favorite terrible selfie... uh, clue.",
    ],
    personalMemory:
      "[Memory Placeholder #3]: Convinced the whole group to go out for midnight waffles in pajamas.",
    evidenceClue:
      "Witness 03 accidentally let slip that everyone is gathering near Scenic Overlook Ridge.",
    optionalVoiceNote: {
      title: 'Voice Memo #03 — Chaotic Laughing Fit',
      duration: '0:11',
      transcript:
        '"Wait are we recording? Hahaha okay tell her we are 100% NOT hiding confetti!"',
    },
    associatedScrapbookPageId: 'page-07',
    associatedBoardCardId: 'card-w3-overlook',
    position: [-7.6, 0, 2.0],
    rotation: 1.4,
    locationInRoom: 'West Window Alcove',
  },
  {
    id: 'witness-04',
    index: 4,
    displayName: 'Friend 04 (Elena Placeholder)',
    shortName: 'The Old Friend',
    relationship: 'Childhood Friend',
    modelUrl: '/models/characters/witness_04.glb',
    accentColor: '#7189b2',
    jacketColorName: 'Slate Blue',
    accessoryLabel: 'Round Glasses',
    personality: 'Calm, nostalgic, observant, smiles knowingly.',
    introDialogue:
      "Hello, Investigator. Take a breath—some mysteries aren't meant to be solved in a hurry.",
    dialogueLines: [
      "I've known the subject since back when she used to doodle tiny stars in every notebook margin.",
      "Looking at you right now reminds me so much of those early adventures we had.",
      "Have you looked closely at the childhood star doodles in the Scrapbook yet?",
    ],
    personalMemory:
      "[Memory Placeholder #4]: Years of inside jokes and tiny five-pointed stars drawn in pen margins.",
    evidenceClue:
      "Witness 04 recalls the missing girl's signature habit of doodling tiny stars in notebook margins.",
    optionalVoiceNote: {
      title: 'Voice Memo #04 — Nostalgic Note',
      duration: '0:21',
      transcript:
        '"No matter how many years pass, you still carry the exact same spark in your smile."',
    },
    associatedScrapbookPageId: 'page-02',
    associatedBoardCardId: 'card-w4-stars',
    position: [-3.8, 0, 5.2],
    rotation: 2.35,
    locationInRoom: 'South-West Reading Sofa',
  },
  {
    id: 'witness-05',
    index: 5,
    displayName: 'Friend 05 (Nora Placeholder)',
    shortName: 'The Secret Keeper',
    relationship: 'Vault Keeper of Inside Jokes',
    modelUrl: '/models/characters/witness_05.glb',
    accentColor: '#9878a8',
    jacketColorName: 'Lavender Plum',
    accessoryLabel: 'Plum Beanie',
    personality: 'Playfully secretive, speaks in lighthearted riddles.',
    introDialogue:
      "Shh, Detective. Every great mystery hides its biggest clue in plain sight—sometimes right in a mirror.",
    dialogueLines: [
      "Someone entrusted me with the exact date circled on the celebration calendar.",
      "I promised not to spoil the ending... though your partner over there looks terribly nervous and excited.",
      "Connect the wildflowers and calendar date to the Overlook destination on the corkboard!",
    ],
    personalMemory:
      "[Memory Placeholder #5]: Safeguarded every surprise plan without spilling a single word early.",
    evidenceClue:
      "Witness 05 confirms the date isn't a disappearance—it's a carefully planned celebration!",
    optionalVoiceNote: {
      title: 'Voice Memo #05 — Whispered Coordinates',
      duration: '0:15',
      transcript:
        '"Coordinates locked. Sunset time. Don\'t forget to smile when you figure it out."',
    },
    associatedScrapbookPageId: 'page-08',
    associatedBoardCardId: 'card-w2-flowers',
    position: [7.2, 0, -5.8],
    rotation: -0.75,
    locationInRoom: 'North-East Archive Corner',
  },
  {
    id: 'witness-06',
    index: 6,
    displayName: 'Friend 06 (Devon Placeholder)',
    shortName: 'The Sarcastic One',
    relationship: 'Dry-Wit Roasting Specialist',
    modelUrl: '/models/characters/witness_06.glb',
    accentColor: '#c17b55',
    jacketColorName: 'Caramel Brown',
    accessoryLabel: 'Field Cap',
    personality: 'Dry, deadpan sarcastic, secretly deeply caring.',
    introDialogue:
      "Oh wow, a whole detective agency. Truly, Sherlock Holmes is shaking in his boots right now.",
    dialogueLines: [
      "Let's review the 'missing person' profile: iced latte in hand, vintage camera slung around her neck.",
      "Honestly, if someone didn't know better, I'd say she just wandered off looking for the best sunset lighting.",
      "Funny... you've got that exact same coffee-powered stubbornness in your eyes, Investigator.",
    ],
    personalMemory:
      "[Memory Placeholder #6]: Refuses to start any morning trip without finding a great iced latte first.",
    evidenceClue:
      "Witness 06's description: always spotted holding an iced latte and a vintage camera.",
    optionalVoiceNote: {
      title: 'Voice Memo #06 — Deadpan Dedication',
      duration: '0:13',
      transcript:
        '"Look, I\'m not good at mushy speeches, so just have the best birthday ever. Deal?"',
    },
    associatedScrapbookPageId: 'page-05',
    associatedBoardCardId: 'card-w6-camera',
    position: [1.8, 0, 5.9],
    rotation: -2.4,
    locationInRoom: 'South-East Coffee Cart',
  },
  {
    id: 'witness-07',
    index: 7,
    displayName: 'Friend 07 (Lucas Placeholder)',
    shortName: 'The Observer',
    relationship: 'Sharp-Eyed Photographer Friend',
    modelUrl: '/models/characters/witness_07.glb',
    accentColor: '#668b9c',
    jacketColorName: 'Ocean Teal',
    accessoryLabel: 'Observer Glasses',
    personality: 'Quiet, thoughtful, notices visual details everyone else misses.',
    introDialogue:
      "Quiet on the surface, but I couldn't help noticing the outfit details from the last sighting...",
    dialogueLines: [
      "Warm burnt-orange explorer jacket. Teal trousers. A bright mustard scarf.",
      "Think carefully about those exact colors, Detective. Have you looked down at your own coat lately?",
      "Check the explorer photograph pinned on the Evidence Board—it lines up 100% with what I saw.",
    ],
    personalMemory:
      "[Memory Placeholder #7]: Always spots the golden hour light first and frames everyone's best candid smiles.",
    evidenceClue:
      "Witness 07's sighting: Orange jacket, teal trousers, and mustard scarf—identical to YOUR outfit!",
    optionalVoiceNote: {
      title: 'Voice Memo #07 — Observation Log',
      duration: '0:16',
      transcript:
        '"Every detail in frame points right back to one person. Keep looking closely."',
    },
    associatedScrapbookPageId: 'page-03',
    associatedBoardCardId: 'card-w7-outfit',
    position: [3.4, 0, -1.3],
    rotation: -1.7,
    locationInRoom: 'Central-East Pillar',
  },
  {
    id: 'witness-08',
    index: 8,
    displayName: 'Friend 08 (Chloe Placeholder)',
    shortName: 'The Final Witness',
    relationship: 'Keeper of the Final Clue',
    modelUrl: '/models/characters/witness_08.glb',
    accentColor: '#b86e83',
    jacketColorName: 'Dusty Rose',
    accessoryLabel: 'Rose Scarf',
    personality: 'Warm, reassuring, beaming like she is about to cry happy tears.',
    introDialogue:
      "You're doing amazing, Detective. You're only one step away from realizing why we're all really here.",
    dialogueLines: [
      "Every witness in this room came together because one person means the entire world to us.",
      "Once you finish linking the witness clues and scrapbook pages on the corkboard, talk to your partner.",
      "He's been waiting to take you somewhere special at the Scenic Overlook.",
    ],
    personalMemory:
      "[Memory Placeholder #8]: Planned the final surprise route so all memories converge at sunset.",
    evidenceClue:
      "Witness 08 confirms the trail ends at Scenic Overlook, where your partner has something important to ask.",
    optionalVoiceNote: {
      title: 'Voice Memo #08 — The Final Hint',
      duration: '0:19',
      transcript:
        '"Follow your heart to the overlook. Oh—and maybe say yes when he gets nervous!"',
    },
    associatedScrapbookPageId: 'page-06',
    associatedBoardCardId: 'card-w3-overlook',
    position: [-1.8, 0, -5.6],
    rotation: 0.2,
    locationInRoom: 'North-West Window',
  },
];

export const INVESTIGATION_ROOM_OBSTACLES: RoomObstacle[] = [
  // Area A: Witness Desk & Chair Behind It (merged so player cannot wedge in-between)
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

  // Colleague NPC
  { id: 'colleague-npc', kind: 'circle', x: COLLEAGUE_POSITION[0], z: COLLEAGUE_POSITION[2], radius: 0.55 },

  // All 8 Witness NPCs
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
    chapterTitle: 'Chapter I — The Case Begins',
    photoLabel: '[Photo Placeholder 01: Cozy Morning Light]',
    photoTint: '#f5d6b8',
    captionPlaceholder: '[Caption Placeholder: First snapshot before the mystery began]',
    handwrittenNote:
      "Note from Detective Desk: Notice how warm the morning feels whenever we team up.",
    dateLabel: 'Page 1 of 8',
    relatedWitnessId: 'witness-01',
  },
  {
    id: 'page-02',
    pageNumber: 2,
    chapterTitle: 'Chapter II — Margin Star Doodles',
    photoLabel: '[Photo Placeholder 02: Notebook with Drawn Stars]',
    photoTint: '#d8e3f0',
    captionPlaceholder: '[Caption Placeholder: Little stars sketched in the margins]',
    handwrittenNote:
      "Every page has tiny five-pointed stars along the border—just like Friend 04 remembered!",
    dateLabel: 'Page 2 of 8',
    revealsClueId: 'card-sb-doodles',
    clueTitle: 'Scrapbook Clue: Margin Star Sketch',
    clueSummary: 'Tiny 5-pointed stars drawn in ink—identical to the Investigator’s own handwriting.',
    relatedWitnessId: 'witness-04',
  },
  {
    id: 'page-03',
    pageNumber: 3,
    chapterTitle: 'Chapter III — Explorer Silhouette',
    photoLabel: '[Photo Placeholder 03: Jacket & Scarf Snapshot]',
    photoTint: '#f4c7a1',
    captionPlaceholder: '[Caption Placeholder: Orange jacket & mustard scarf in autumn breeze]',
    handwrittenNote:
      "Wait... why is there a Polaroid of someone wearing my exact mustard scarf?!",
    dateLabel: 'Page 3 of 8',
    relatedWitnessId: 'witness-07',
  },
  {
    id: 'page-04',
    pageNumber: 4,
    chapterTitle: 'Chapter IV — Pressed Wildflowers',
    photoLabel: '[Photo Placeholder 04: Pressed Golden Blossoms]',
    photoTint: '#d8e8d4',
    captionPlaceholder: '[Caption Placeholder: Tucked neatly between the pages]',
    handwrittenNote:
      "Friend 02 mentioned these exact wildflowers on the way up toward the trail.",
    dateLabel: 'Page 4 of 8',
    relatedWitnessId: 'witness-02',
  },
  {
    id: 'page-05',
    pageNumber: 5,
    chapterTitle: 'Chapter V — Latte & Shutter Clicks',
    photoLabel: '[Photo Placeholder 05: Iced Latte & Vintage Camera]',
    photoTint: '#ebd8c8',
    captionPlaceholder: '[Caption Placeholder: Never goes anywhere without film & espresso]',
    handwrittenNote:
      "That's literally my go-to café order... and my favorite camera strap.",
    dateLabel: 'Page 5 of 8',
    revealsClueId: 'card-sb-habits',
    clueTitle: 'Scrapbook Clue: Camera & Coffee Snapshot',
    clueSummary: 'A vintage camera and iced latte—the exact daily ritual described by Friend 06.',
    relatedWitnessId: 'witness-06',
  },
  {
    id: 'page-06',
    pageNumber: 6,
    chapterTitle: 'Chapter VI — Shared Laughter',
    photoLabel: '[Photo Placeholder 06: Candid Group Smile]',
    photoTint: '#f3d3da',
    captionPlaceholder: '[Caption Placeholder: Inside jokes that make everyone double over laughing]',
    handwrittenNote:
      "Everyone in this album seems to adore the 'missing girl' more than words can say.",
    dateLabel: 'Page 6 of 8',
    relatedWitnessId: 'witness-08',
  },
  {
    id: 'page-07',
    pageNumber: 7,
    chapterTitle: 'Chapter VII — Map to Scenic Overlook',
    photoLabel: '[Photo Placeholder 07: Hand-Drawn Cliff Trail Map]',
    photoTint: '#e2ead4',
    captionPlaceholder: '[Caption Placeholder: Winding coastal road to golden-hour ridge]',
    handwrittenNote:
      "Red ink circle on the map: SCENIC OVERLOOK RIDGE — Arrival Time: Sunset.",
    dateLabel: 'Page 7 of 8',
    revealsClueId: 'card-sb-map',
    clueTitle: 'Scrapbook Clue: Scenic Overlook Map',
    clueSummary: 'A hand-drawn coastal map pointing directly to Scenic Overlook Ridge at sunset.',
    relatedWitnessId: 'witness-03',
  },
  {
    id: 'page-08',
    pageNumber: 8,
    chapterTitle: 'Chapter VIII — Today’s Date',
    photoLabel: '[Photo Placeholder 08: Sealed Envelope Silhouette]',
    photoTint: '#f7e5b7',
    captionPlaceholder: '[Caption Placeholder: A celebration years in the making]',
    handwrittenNote:
      "Written at the bottom in golden ink: 'Happy Birthday. Check the Evidence Board.'",
    dateLabel: 'Page 8 of 8',
    revealsClueId: 'card-sb-birthday',
    clueTitle: 'Scrapbook Clue: Birthday Date Entry',
    clueSummary: "Today's date is circled in gold—it's a birthday celebration, not a disappearance!",
    relatedWitnessId: 'witness-05',
  },
];

export const EVIDENCE_BOARD_CARDS: EvidenceBoardCard[] = [
  // Row 1: Witness Statements
  {
    id: 'card-w7-outfit',
    title: 'Outfit Sighting (Witness 07)',
    category: 'witness',
    summary: 'Subject wears an orange explorer jacket, teal trousers, and a mustard scarf.',
    sourceLabel: 'Witness 07 — The Observer',
    unlockRequirement: {
      type: 'witness',
      targetId: 'witness-07',
      hint: 'Interview Witness 07 (Ocean Teal jacket near East Pillar) to unlock.',
    },
    boardPos: { x: 18, y: 22 },
    pinColor: '#c96c5d',
  },
  {
    id: 'card-w4-stars',
    title: 'Star Doodles (Witness 04)',
    category: 'witness',
    summary: 'Friend 04 recalls she always draws tiny 5-pointed stars in her margins.',
    sourceLabel: 'Witness 04 — The Old Friend',
    unlockRequirement: {
      type: 'witness',
      targetId: 'witness-04',
      hint: 'Interview Witness 04 (Glasses, by SW Sofa) to unlock.',
    },
    boardPos: { x: 41, y: 20 },
    pinColor: '#7189b2',
  },
  {
    id: 'card-w6-camera',
    title: 'Latte & Camera (Witness 06)',
    category: 'witness',
    summary: 'Never seen without an iced latte and a vintage camera.',
    sourceLabel: 'Witness 06 — The Sarcastic One',
    unlockRequirement: {
      type: 'witness',
      targetId: 'witness-06',
      hint: 'Interview Witness 06 (by SE Coffee Cart) to unlock.',
    },
    boardPos: { x: 64, y: 22 },
    pinColor: '#c17b55',
  },
  {
    id: 'card-w2-flowers',
    title: 'Wildflowers & Secret (Witness 02/05)',
    category: 'witness',
    summary: 'Fresh favorite wildflowers & a secret celebration planned for today.',
    sourceLabel: 'Witness 02 or 05',
    unlockRequirement: {
      type: 'witness',
      targetId: 'witness-02',
      hint: 'Interview Witness 02 (Sage beanie by E Window) to unlock.',
    },
    boardPos: { x: 84, y: 24 },
    pinColor: '#6f9c91',
  },

  // Row 2: Photographs & Location Clues & Scrapbook Clues
  {
    id: 'card-photo-mirror',
    title: 'Archive Photo: Explorer Silhouette',
    category: 'photo',
    summary: 'Snapshot of the Investigator’s own coat, teal pants, and mustard scarf.',
    sourceLabel: 'Case Folder Photograph',
    unlockRequirement: { type: 'always', hint: 'Available on the board.' },
    boardPos: { x: 16, y: 74 },
    pinColor: '#d4af37',
  },
  {
    id: 'card-sb-doodles',
    title: 'Scrapbook P.2: Margin Stars',
    category: 'scrapbook',
    summary: 'Inked star sketches matching the Investigator’s personal style.',
    sourceLabel: 'Scrapbook Table (Page 2)',
    unlockRequirement: {
      type: 'scrapbook',
      targetId: 'page-02',
      hint: 'Read Page 2 in the Scrapbook Table to unlock.',
    },
    boardPos: { x: 38, y: 76 },
    pinColor: '#d4af37',
  },
  {
    id: 'card-sb-habits',
    title: 'Scrapbook P.5: Morning Habit',
    category: 'scrapbook',
    summary: 'Polaroid of her go-to iced latte beside a classic film camera.',
    sourceLabel: 'Scrapbook Table (Page 5)',
    unlockRequirement: {
      type: 'scrapbook',
      targetId: 'page-05',
      hint: 'Read Page 5 in the Scrapbook Table to unlock.',
    },
    boardPos: { x: 61, y: 74 },
    pinColor: '#d4af37',
  },
  {
    id: 'card-sb-birthday',
    title: 'Scrapbook P.8: Birthday Entry',
    category: 'scrapbook',
    summary: "Gold-circled date revealing today is a surprise birthday celebration.",
    sourceLabel: 'Scrapbook Table (Page 8)',
    unlockRequirement: {
      type: 'scrapbook',
      targetId: 'page-08',
      hint: 'Read Page 8 in the Scrapbook Table to unlock.',
    },
    boardPos: { x: 82, y: 76 },
    pinColor: '#b86e83',
  },
  {
    id: 'card-w3-overlook',
    title: 'Sighting: Up the Ridge (Witness 03/08)',
    category: 'witness',
    summary: 'Witnesses 03 & 08 saw everyone heading toward the golden-hour ridge.',
    sourceLabel: 'Witness 03 & 08',
    unlockRequirement: {
      type: 'witness',
      targetId: 'witness-03',
      hint: 'Interview Witness 03 (West Window Alcove) to unlock.',
    },
    boardPos: { x: 50, y: 48 },
    pinColor: '#d6a64d',
  },
  {
    id: 'card-sb-map',
    title: 'Location Clue: Scenic Overlook',
    category: 'location',
    summary: 'Sunset coastal viewpoint where every clue and friend converges.',
    sourceLabel: 'Scrapbook Map (Page 7)',
    unlockRequirement: {
      type: 'scrapbook',
      targetId: 'page-07',
      hint: 'Read Page 7 in the Scrapbook Table to unlock.',
    },
    boardPos: { x: 74, y: 49 },
    pinColor: '#4f772d',
  },
];

export const EVIDENCE_CONNECTION_RULES: EvidenceConnectionRule[] = [
  {
    id: 'conn-outfit',
    cardA: 'card-w7-outfit',
    cardB: 'card-photo-mirror',
    deductionTitle: 'Deduction 1: The Signature Outfit',
    deductionText:
      'Wait... orange jacket, teal trousers, mustard scarf—that exact description matches YOU!',
  },
  {
    id: 'conn-stars',
    cardA: 'card-w4-stars',
    cardB: 'card-sb-doodles',
    deductionTitle: 'Deduction 2: The Familiar Margin Stars',
    deductionText:
      "The 'missing girl' draws the exact same margin stars you always doodle.",
  },
  {
    id: 'conn-habits',
    cardA: 'card-w6-camera',
    cardB: 'card-sb-habits',
    deductionTitle: 'Deduction 3: Camera & Iced Latte',
    deductionText:
      'Her favorite coffee and camera are identical to your own.',
  },
  {
    id: 'conn-birthday',
    cardA: 'card-w2-flowers',
    cardB: 'card-sb-birthday',
    deductionTitle: 'Deduction 4: A Birthday Surprise',
    deductionText:
      'Nobody was ever in trouble—your friends planned a secret celebration for today!',
  },
  {
    id: 'conn-destination',
    cardA: 'card-w3-overlook',
    cardB: 'card-sb-map',
    deductionTitle: 'Deduction 5: Final Destination Confirmed',
    deductionText:
      'Every trail, clue, and friend points directly to Scenic Overlook Ridge at sunset!',
  },
];

export const CAR_JOURNEY_DIALOGUE: { speaker: string; line: string }[] = [
  {
    speaker: 'Colleague',
    line: "Quite a case today, wasn't it? Eight witnesses and not a single one looked worried.",
  },
  {
    speaker: 'Colleague',
    line: "Have you noticed how oddly specific their descriptions were? The orange coat, the camera, those doodles...",
  },
  {
    speaker: 'Colleague',
    line: "Truth is, I didn't drag you into the office just to solve a stranger's case.",
  },
  {
    speaker: 'Colleague',
    line: "Look up ahead—the sunset over Scenic Overlook. We're here.",
  },
];

export const IDENTITY_REVEAL_DIALOGUE: { speaker: string; line: string }[] = [
  {
    speaker: 'Colleague',
    line: "Take one more look at all the clues we gathered today, Detective.",
  },
  {
    speaker: 'Colleague',
    line: "The infectious laugh. The wildflower obsession. The vintage camera. The mustard scarf you're wearing right now.",
  },
  {
    speaker: 'Colleague',
    line: "None of your friends were reporting someone missing...",
  },
  {
    speaker: 'Colleague',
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
