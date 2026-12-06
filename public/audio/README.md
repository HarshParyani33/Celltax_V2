# Audio & Soundtrack Guide (`public/audio/`)

By default, **Operation: Find Her** plays a zero-dependency procedural Web Audio instrumental soundtrack (`src/utils/musicManager.ts`) paired with procedural sound effects (`src/utils/audio.ts`), with smooth 1-second crossfades and zero external network dependencies.

## Optional Custom Royalty-Free Audio Files

To replace any track with a local `.mp3` or `.ogg` file:

1. Place your royalty-free audio files inside `public/audio/bgm/` using these recommended filenames:
   - `01_menu.mp3` — Main menu / access terminal
   - `02_briefing.mp3` — Case briefing
   - `03_investigation.mp3` — Investigation room
   - `04_witness.mp3` — Witness dialogue
   - `05_scrapbook.mp3` — Scrapbook
   - `06_evidence_board.mp3` — Evidence board
   - `07_car_journey.mp3` — Car journey
   - `08_identity_reveal.mp3` — Identity reveal
   - `09_proposal.mp3` — Proposal
   - `10_dinner_date.mp3` — Romantic dinner date
   - `11_birthday_letter.mp3` — Final birthday letter and gallery

2. Register enabled filenames in `public/audio/tracks.json`:
   ```json
   {
     "availableTracks": {
       "proposal": "/audio/bgm/09_proposal.mp3",
       "dinner_date": "/audio/bgm/10_dinner_date.mp3"
     }
   }
   ```

Any track not listed in `tracks.json` automatically uses the built-in procedural instrumental composition so the game never produces broken network requests or silent crashes.
