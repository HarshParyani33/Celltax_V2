import { spawn, execSync } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';

console.log('--- STARTING COMPLETE 3D ADVENTURE END-TO-END VERIFICATION ---');

function findBrowserPath() {
  const envCandidates = [
    process.env.CHROME_BIN,
    process.env.BROWSER_PATH,
    process.env.EDGE_BIN,
  ];
  for (const envPath of envCandidates) {
    if (envPath && fs.existsSync(envPath)) return envPath;
  }

  const standardCandidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Microsoft\\Edge\\Application\\msedge.exe'),
  ];

  for (const candidate of standardCandidates) {
    if (candidate && fs.existsSync(candidate)) return candidate;
  }

  const isWin = process.platform === 'win32';
  const pathCommands = isWin ? ['where.exe chrome', 'where.exe msedge'] : ['which google-chrome'];
  for (const cmd of pathCommands) {
    try {
      const stdout = execSync(cmd, { stdio: ['pipe', 'pipe', 'ignore'], encoding: 'utf8' }).trim();
      const firstLine = stdout.split(/\r?\n/)[0]?.trim();
      if (firstLine && fs.existsSync(firstLine)) return firstLine;
    } catch { }
  }

  throw new Error('No Chromium-based browser found.');
}

const BROWSER_PATH = findBrowserPath();
const USER_DATA_DIR = path.resolve('temp_chrome_3d_test_dir');
const DEBUG_PORT = 9339;
const PREVIEW_PORT = process.env.PREVIEW_PORT || '5173';
const BASE_URL = `http://127.0.0.1:${PREVIEW_PORT}`;

let chromeProc = null;
let ws = null;
let reqId = 1;
const pendingRequests = new Map();
const consoleErrors = [];
const pageExceptions = [];
const loadedModels = new Set();
const failedRequests = [];

function cdpSend(method, params = {}) {
  const id = reqId++;
  return new Promise((resolve, reject) => {
    pendingRequests.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function evalInBrowser(expr) {
  const res = await cdpSend('Runtime.evaluate', {
    expression: expr,
    awaitPromise: true,
    returnByValue: true,
  });
  if (res.exceptionDetails) {
    throw new Error('Browser eval error: ' + JSON.stringify(res.exceptionDetails));
  }
  return res.result?.value;
}

async function clickButtonContaining(text) {
  const clicked = await evalInBrowser(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const match = btns.find(b => b.textContent && b.textContent.includes(${JSON.stringify(text)}));
    if (match) { match.click(); return true; }
    return false;
  })()`);
  if (!clicked) {
    throw new Error(`Could not find button containing: ${text}`);
  }
}

async function saveShot(filename) {
  const res = await cdpSend('Page.captureScreenshot', { format: 'png' });
  const outPath = path.resolve('view', filename);
  fs.writeFileSync(outPath, Buffer.from(res.data, 'base64'));
  console.log(`  -> Captured ${filename}`);
}

async function getDebuggerUrl() {
  for (let i = 0; i < 30; i++) {
    try {
      const json = await new Promise((resolve, reject) => {
        const req = http.get(`http://127.0.0.1:${DEBUG_PORT}/json`, (res) => {
          let data = '';
          res.on('data', (chunk) => data += chunk);
          res.on('end', () => resolve(data));
        });
        req.on('error', reject);
        req.end();
      });
      const list = JSON.parse(json);
      const page = list.find((item) => item.type === 'page');
      if (page && page.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch { }
    await wait(250);
  }
  throw new Error('Failed to connect to Chrome DevTools port ' + DEBUG_PORT);
}

async function runVerification() {
  try {
    console.log('1. Launching headless browser on port ' + DEBUG_PORT + '...');
    chromeProc = spawn(BROWSER_PATH, [
      '--headless=new',
      `--remote-debugging-port=${DEBUG_PORT}`,
      `--user-data-dir=${USER_DATA_DIR}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--autoplay-policy=no-user-gesture-required',
      '--window-size=1440,960',
      `${BASE_URL}/`,
    ]);

    const wsUrl = await getDebuggerUrl();
    ws = new WebSocket(wsUrl);
    await new Promise((resolve) => ws.onopen = resolve);

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pendingRequests.has(msg.id)) {
        const { resolve, reject } = pendingRequests.get(msg.id);
        pendingRequests.delete(msg.id);
        if (msg.error) reject(msg.error);
        else resolve(msg.result);
      } else if (msg.method === 'Runtime.consoleAPICalled') {
        if (msg.params.type === 'error') {
          consoleErrors.push(msg.params.args.map((a) => a.value || a.description || JSON.stringify(a)).join(' '));
        }
      } else if (msg.method === 'Runtime.exceptionThrown') {
        pageExceptions.push(msg.params.exceptionDetails?.exception?.description || 'Exception');
      } else if (msg.method === 'Network.responseReceived') {
        const url = msg.params.response?.url || '';
        const status = msg.params.response?.status;
        if (url.includes('.glb')) {
          if (status >= 200 && status < 400) loadedModels.add(url.split('/').pop());
          else failedRequests.push(`${url} HTTP ${status}`);
        }
      }
    };

    await cdpSend('Runtime.enable');
    await cdpSend('Page.enable');
    await cdpSend('Network.enable');

    console.log('2. Checking /archive redirects to / and opening root / cleanly...');
    await cdpSend('Page.navigate', { url: `${BASE_URL}/archive` });
    await wait(900);
    const redirectedPath = await evalInBrowser(`window.location.pathname`);
    if (redirectedPath !== '/') {
      throw new Error(`Expected legacy /archive route to redirect to /, got ${redirectedPath}`);
    }
    await evalInBrowser(`window.localStorage.removeItem('celltax_3d_adventure_progression_v2')`);
    await cdpSend('Page.reload');
    await wait(2600);

    for (let i = 0; i < 30; i++) {
      if (loadedModels.size >= 7) break;
      await wait(200);
    }
    console.log(`  -> Loaded ${loadedModels.size}/7 GLB models`);
    if (loadedModels.size < 7) throw new Error('Not all 7 GLBs loaded');
    if (failedRequests.length > 0) throw new Error('Failed GLB requests: ' + failedRequests.join(', '));

    console.log('3. Verifying cinematic hallway establishing shot (no blocking modal or Next button)...');
    await clickButtonContaining('SOUND OFF');
    await wait(250);
    await evalInBrowser(`document.querySelector('button[aria-label="Open audio volume controls"]').click()`);
    await wait(250);
    const hasMixer = await evalInBrowser(`document.body.innerText.includes("SOUNDTRACK MIXER")`);
    if (!hasMixer) throw new Error('Audio mixer controls failed to open');
    await evalInBrowser(`document.querySelector('button[aria-label="Close audio mixer"]').click()`);
    await wait(700);

    const hasNextButton = await evalInBrowser(`Array.from(document.querySelectorAll('button')).some(b => /\\bNEXT\\b/i.test(b.textContent || ''))`);
    if (hasNextButton) throw new Error('Hallway opening must NOT have a Next button');

    await saveShot('23_hallway_opening.png');

    // Wait for establishing shot (~2.3s) to hand over playable walk_and_talk control
    await wait(1600);
    const hasSub1 = await evalInBrowser(`document.body.innerText.includes("strange one today") || document.body.innerText.includes("gone missing")`);
    if (!hasSub1) throw new Error('Expected cinematic Mystery Man bottom subtitles to appear automatically');

    // Verify Mystery Man stops beside player when she stands still (does not walk ahead alone)
    const standP1 = await evalInBrowser(`window.__ADVENTURE_DEBUG__`);
    const standC1 = await evalInBrowser(`window.__COMPANION_DEBUG__`);
    await wait(700);
    const standC2 = await evalInBrowser(`window.__COMPANION_DEBUG__`);
    if (Math.abs(standC2.z - standC1.z) > 0.35) {
      throw new Error(`Mystery Man walked ahead while player stood still: ${JSON.stringify({ standC1, standC2, standP1 })}`);
    }

    console.log('3b. Walk-and-talk down Hallway side-by-side toward Room 207...');
    const hallStartPlayer = await evalInBrowser(`window.__ADVENTURE_DEBUG__`);
    const hallStartCompanion = await evalInBrowser(`window.__COMPANION_DEBUG__`);
    await evalInBrowser(`(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft', bubbles: true }));
    })()`);
    await wait(1100);
    await saveShot('24_hallway_walking_subtitle.png');
    await wait(1900);
    await evalInBrowser(`(() => {
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ShiftLeft', bubbles: true }));
    })()`);
    await wait(1800);

    const hallMidPlayer = await evalInBrowser(`window.__ADVENTURE_DEBUG__`);
    const hallMidCompanion = await evalInBrowser(`window.__COMPANION_DEBUG__`);
    console.log('  -> Hallway move:', { hallStartPlayer, hallMidPlayer, hallStartCompanion, hallMidCompanion });
    if (!hallMidPlayer || hallMidPlayer.z >= hallStartPlayer.z - 2.0) {
      throw new Error(`Player did not advance down hallway: ${JSON.stringify({ hallStartPlayer, hallMidPlayer })}`);
    }
    if (!hallMidCompanion || hallMidCompanion.z >= hallStartCompanion.z - 1.5) {
      throw new Error(`Mystery Man did not walk down hallway with player: ${JSON.stringify({ hallStartCompanion, hallMidCompanion })}`);
    }

    const hasDoorPrompt = await evalInBrowser(`document.body.innerText.includes("E — Open Door")`);
    if (!hasDoorPrompt) throw new Error('Expected "E — Open Door" prompt near investigation room door');
    await saveShot('24b_hallway_at_door_prompt.png');

    console.log('3c. Pressing E to open Investigation Room door smoothly...');
    await evalInBrowser(`window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', bubbles: true }))`);
    await evalInBrowser(`window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE', bubbles: true }))`);
    await wait(950);
    await saveShot('24c_hallway_door_opening.png');

    // Wait for smooth doorway glide & seamless room entrance
    await wait(1900);
    await saveShot('25_room_entrance_with_companion.png');

    const roomCastDebug = await evalInBrowser(`window.__ROOM_CAST_DEBUG__`);
    console.log('  -> Room cast composition:', roomCastDebug);
    if (
      !roomCastDebug ||
      roomCastDebug.witnessCount !== 6 ||
      !roomCastDebug.hasInvestigator ||
      !roomCastDebug.hasColleague ||
      roomCastDebug.totalPhysicalCharacters !== 8
    ) {
      throw new Error(`Expected 6 witnesses + Investigator + Colleague = 8 characters, got ${JSON.stringify(roomCastDebug)}`);
    }

    console.log('4. Verifying Mystery Man companion following AI inside Investigation Room...');
    const startDebug = await evalInBrowser(`window.__ADVENTURE_DEBUG__`);
    const compStartDebug = await evalInBrowser(`window.__COMPANION_DEBUG__`);
    await evalInBrowser(`(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft', bubbles: true }));
    })()`);
    await wait(1400);
    await evalInBrowser(`(() => {
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyA', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ShiftLeft', bubbles: true }));
    })()`);
    await wait(700);
    const midDebug = await evalInBrowser(`window.__ADVENTURE_DEBUG__`);
    const compMidDebug = await evalInBrowser(`window.__COMPANION_DEBUG__`);
    console.log('  -> Room move:', { startDebug, midDebug, compStartDebug, compMidDebug });
    if (!midDebug || midDebug.z >= startDebug.z - 0.5) {
      throw new Error(`Player failed to move forward in room! start=${JSON.stringify(startDebug)}, after=${JSON.stringify(midDebug)}`);
    }
    if (!compMidDebug || compMidDebug.z >= compStartDebug.z - 0.3 || compMidDebug.distToPlayer < 0.78) {
      throw new Error(`Companion failed to follow cleanly without overlap! ${JSON.stringify(compMidDebug)}`);
    }
    await saveShot('26_companion_following.png');

    console.log('4b. Walking near Bookshelf / Witness Desk to test contextual companion reaction...');
    await evalInBrowser(`(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA', bubbles: true }));
    })()`);
    await wait(950);
    await evalInBrowser(`(() => {
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyA', bubbles: true }));
    })()`);
    await wait(600);
    await saveShot('27_companion_near_witness.png');

    console.log('4c. Verifying live 3D witness interview with real audio + two-shot facing + bottom captions (no dialog box)...');
    await clickButtonContaining('W01: Pragati');
    await wait(900);
    const liveDialogOpen = await evalInBrowser(`Boolean(document.querySelector('[role="dialog"]'))`);
    if (liveDialogOpen) throw new Error('Live 3D witness interview must NOT open an opaque modal dialog box!');
    const liveAudioStart = await evalInBrowser(`window.__WITNESS_AUDIO_DEBUG__`);
    console.log('  -> Live Pragati audio:', liveAudioStart);
    if (!liveAudioStart || liveAudioStart.witnessId !== 'witness-01' || !liveAudioStart.isPlaying || liveAudioStart.mode !== 'audio') {
      throw new Error(`Expected live Pragati audio in mode="audio", got ${JSON.stringify(liveAudioStart)}`);
    }
    const hasPragatiSub = await evalInBrowser(`document.body.innerText.includes("There's something about her that I think you should know.")`);
    if (!hasPragatiSub) throw new Error('Pragati bottom-center synchronized caption did not render during live interview');
    await saveShot('31_live_witness_captions.png');

    // Test Pause / Resume during live interview without losing playback
    await clickButtonContaining('PAUSE VOICE');
    await wait(250);
    const pausedAudio = await evalInBrowser(`window.__WITNESS_AUDIO_DEBUG__`);
    if (!pausedAudio || !pausedAudio.isPaused || pausedAudio.isPlaying) {
      throw new Error(`Expected live interview PAUSE VOICE to pause audio cleanly, got ${JSON.stringify(pausedAudio)}`);
    }
    await clickButtonContaining('RESUME VOICE');
    await wait(250);
    const resumedAudio = await evalInBrowser(`window.__WITNESS_AUDIO_DEBUG__`);
    if (!resumedAudio || resumedAudio.isPaused || !resumedAudio.isPlaying) {
      throw new Error(`Expected RESUME VOICE to resume audio cleanly, got ${JSON.stringify(resumedAudio)}`);
    }
    await clickButtonContaining('FINISH INTERVIEW');
    await wait(350);
    const afterEndAudio = await evalInBrowser(`window.__WITNESS_AUDIO_DEBUG__`);
    if (afterEndAudio && afterEndAudio.isPlaying) {
      throw new Error('Ending live witness interview did not stop audio playback');
    }

    console.log('5. Testing Area A: Mystery Recording File 07 + All 6 Real Witness Recordings & Verbatim Dossiers...');
    await clickButtonContaining('DESK');
    await wait(500);
    await clickButtonContaining('OPEN FILE');
    await wait(350);
    const hasEncryptedNotice = await evalInBrowser(`document.body.innerText.includes("DECRYPTION REQUIRED TO LISTEN")`);
    if (!hasEncryptedNotice) throw new Error('File 07 should start encrypted/locked before 2 interviews');
    await clickButtonContaining('RETURN TO STUDIO');
    await wait(350);

    await clickButtonContaining('DESK');
    await wait(400);
    const expectedNames = ['Pragati', 'Sakshi', 'Nivedya', 'Arti', 'Mahi', 'Kasak'];
    for (const name of expectedNames) {
      const hasName = await evalInBrowser(`document.body.innerText.includes(${JSON.stringify(name)})`);
      if (!hasName) throw new Error(`Expected witness ${name} in desk folders`);
    }
    const expectedSnippets = {
      1: "There's something about her",
      2: 'Mango Dolly',
      3: 'stands by people, especially during difficult times',
      4: 'Chaante maar doongi',
      5: '1+1+1',
      6: 'aura farming kar rahe ho',
    };
    for (let w = 1; w <= 6; w++) {
      if (w === 1) {
        await clickButtonContaining('OPEN FOLDER');
      } else {
        await evalInBrowser(`(() => {
          const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === String(${w}));
          if (btn) btn.click();
        })()`);
      }
      await wait(300);
      // Verify switching dossier stops any previous audio cleanly before clicking PLAY
      const switchedPrePlay = await evalInBrowser(`window.__WITNESS_AUDIO_DEBUG__`);
      if (switchedPrePlay && switchedPrePlay.isPlaying) {
        throw new Error(`Switching to witness ${w} did not stop previous witness audio!`);
      }
      // Verify all 6 real audio files load cleanly & play with real timestamps in mode='audio'
      await clickButtonContaining('PLAY RECORDING');
      await wait(650);
      const playbackDbg = await evalInBrowser(`window.__WITNESS_AUDIO_DEBUG__`);
      console.log(`  -> Witness 0${w} audio check:`, {
        mode: playbackDbg?.mode,
        assetPath: playbackDbg?.assetPath,
        currentTimeSec: playbackDbg?.currentTimeSec,
        durationSec: playbackDbg?.durationSec,
      });
      if (!playbackDbg || playbackDbg.witnessId !== `witness-0${w}` || playbackDbg.mode !== 'audio' || !playbackDbg.isPlaying) {
        throw new Error(`Real audio failed for witness 0${w}: ${JSON.stringify(playbackDbg)}`);
      }
      const snippet = expectedSnippets[w];
      const hasTranscript = await evalInBrowser(`document.body.innerText.includes(${JSON.stringify(snippet)})`);
      if (!hasTranscript) throw new Error(`Verbatim transcript missing for witness 0${w}: ${snippet}`);

      const modalText = await evalInBrowser(`document.body.innerText.toLowerCase()`);
      if (modalText.includes('happy birthday') || modalText.includes('surprise birthday')) {
        throw new Error(`Premature birthday leak found in witness ${w} dossier!`);
      }
      if (w === 4) {
        await saveShot('13_3d_witness_dialogue.png');
      }
      if (w === 6) {
        await clickButtonContaining('PAUSE');
        await wait(200);
        await clickButtonContaining('RESUME');
        await wait(200);
        await clickButtonContaining('STOP');
        await wait(200);
        await clickButtonContaining('REPLAY RECORDING');
        await wait(250);
        const replayed = await evalInBrowser(`window.__WITNESS_AUDIO_DEBUG__`);
        if (!replayed || !replayed.isPlaying || replayed.playCount < 2) {
          throw new Error(`Dossier REPLAY RECORDING failed on witness 6: ${JSON.stringify(replayed)}`);
        }
      }
    }
    await clickButtonContaining('RETURN TO ROOM');
    await wait(450);
    const closedAudio = await evalInBrowser(`window.__WITNESS_AUDIO_DEBUG__`);
    if (closedAudio && closedAudio.isPlaying) {
      throw new Error('Closing witness dossier did not stop audio playback');
    }

    // Open decrypted Mystery Recording File 07 & verify Play -> Transcript -> Stop -> Replay
    await clickButtonContaining('DESK');
    await wait(350);
    await clickButtonContaining('OPEN FILE');
    await wait(450);
    const hasDecryptedBadge = await evalInBrowser(`document.body.innerText.includes("DECRYPTED AUDIO")`);
    if (!hasDecryptedBadge) throw new Error('File 07 did not decrypt after interviewing witnesses');
    await clickButtonContaining('PLAY RECORDING');
    await wait(450);
    const hasRecordingTranscript = await evalInBrowser(`document.body.innerText.includes("Make sure all six of you keep her clues warm") && document.body.innerText.includes("PLAYING RESTRICTED AUDIO")`);
    if (!hasRecordingTranscript) throw new Error('File 07 transcript lines or playback state did not appear on PLAY RECORDING');
    await saveShot('30_mystery_recording_file07.png');
    await clickButtonContaining('STOP TAPE');
    await wait(250);
    const hasReplayBtn = await evalInBrowser(`document.body.innerText.includes("REPLAY RECORDING")`);
    if (!hasReplayBtn) throw new Error('REPLAY RECORDING button did not appear after playback');
    await clickButtonContaining('RETURN TO STUDIO');
    await wait(450);

    console.log('6. Testing Area B: Physical Scrapbook & turning all 6 pages...');
    await clickButtonContaining('SCRAPBOOK');
    await wait(600);
    await saveShot('14_3d_scrapbook.png');
    for (let p = 0; p < 5; p++) {
      await clickButtonContaining('NEXT PAGE');
      await wait(520);
    }
    await clickButtonContaining('CLOSE BOOK');
    await wait(500);

    console.log('7. Testing Area C: Interactive Detective Crossword & SUNSET MEADOW Extraction...');
    await clickButtonContaining('BOARD');
    await wait(500);

    // Type an incorrect letter first, verify gentle feedback without revealing answer
    await evalInBrowser(`document.querySelector('[data-cell-key="4,4"]').click()`);
    await wait(100);
    await cdpSend('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Z', text: 'Z' });
    await clickButtonContaining('CHECK ANSWERS');
    await wait(250);
    const hasGentleFeedback = await evalInBrowser(`document.body.innerText.includes("don't match yet")`);
    if (!hasGentleFeedback) throw new Error('Expected gentle feedback on incorrect crossword letter');

    // Fill all crossword cells cleanly using keyboard dispatch + check extraction
    const answersToFill = [
      { key: '0,10', dir: 'S' }, // 1D SUPPORT
      { key: '1,10', dir: 'U' },
      { key: '2,10', dir: 'P' },
      { key: '3,10', dir: 'P' },
      { key: '4,10', dir: 'O' },
      { key: '5,10', dir: 'R' },
      { key: '6,10', dir: 'T' },
      { key: '1,2', dir: 'D' },  // 2D DANCE
      { key: '2,2', dir: 'A' },
      { key: '3,2', dir: 'N' },
      { key: '4,2', dir: 'C' },
      { key: '5,2', dir: 'E' },
      { key: '1,5', dir: 'B' },  // 3D BREAKFAST
      { key: '2,5', dir: 'R' },
      { key: '3,5', dir: 'E' },
      { key: '4,5', dir: 'A' },
      { key: '5,5', dir: 'K' },
      { key: '6,5', dir: 'F' },
      { key: '7,5', dir: 'A' },
      { key: '8,5', dir: 'S' },
      { key: '9,5', dir: 'T' },
      { key: '2,1', dir: 'T' },  // 4A TANTRUMS
      { key: '2,3', dir: 'N' },
      { key: '2,4', dir: 'T' },
      { key: '2,6', dir: 'U' },
      { key: '2,7', dir: 'M' },
      { key: '2,8', dir: 'S' },
      { key: '3,12', dir: 'B' }, // 5D BLOWING
      { key: '4,12', dir: 'L' },
      { key: '5,12', dir: 'O' },
      { key: '6,12', dir: 'W' },
      { key: '7,12', dir: 'I' },
      { key: '8,12', dir: 'N' },
      { key: '9,12', dir: 'G' },
      { key: '4,4', dir: 'M' },  // 6A MANGODOLLY
      { key: '4,6', dir: 'N' },
      { key: '4,7', dir: 'G' },
      { key: '4,8', dir: 'O' },
      { key: '4,9', dir: 'D' },
      { key: '4,11', dir: 'L' },
      { key: '4,13', dir: 'Y' },
      { key: '5,8', dir: 'R' },  // 7D ORRY
      { key: '6,8', dir: 'R' },
      { key: '7,8', dir: 'Y' },
      { key: '8,0', dir: 'C' },  // 8A CHEEKS
      { key: '8,1', dir: 'H' },
      { key: '8,2', dir: 'E' },
      { key: '8,3', dir: 'E' },
      { key: '8,4', dir: 'K' },
      { key: '9,0', dir: 'O' },  // 8D COLLEGE
      { key: '10,0', dir: 'L' },
      { key: '11,0', dir: 'L' },
      { key: '12,0', dir: 'E' },
      { key: '13,0', dir: 'G' },
      { key: '14,0', dir: 'E' },
      { key: '9,6', dir: 'E' },  // 9A TEMPLE
      { key: '9,7', dir: 'M' },
      { key: '9,8', dir: 'P' },
      { key: '9,9', dir: 'L' },
      { key: '9,10', dir: 'E' },
      { key: '10,9', dir: 'A' }, // 10D LATE
      { key: '11,9', dir: 'T' },
      { key: '12,9', dir: 'E' },
    ];
    for (const item of answersToFill) {
      await evalInBrowser(`document.querySelector('[data-cell-key="${item.key}"]').click()`);
      await cdpSend('Input.dispatchKeyEvent', { type: 'keyDown', key: item.dir, text: item.dir });
    }
    await wait(350);
    const isSolved = await evalInBrowser(`document.body.innerText.includes("SUNSET MEADOW") && document.body.innerText.includes("CASE SOLVED")`);
    if (!isSolved) throw new Error('Detective Crossword did not decode SUNSET MEADOW after all clues solved');
    await saveShot('15_3d_evidence_board_solved.png');

    await clickButtonContaining('PROCEED WITH PARTNER');
    await wait(500);

    console.log('8. Verifying Breakthrough captions auto-progressing into Car Scene (no Next dialog)...');
    const line1 = await evalInBrowser(`document.body.innerText.includes("I think we know where she is.")`);
    if (!line1) throw new Error('Colleague alert line missing');
    await clickButtonContaining('SKIP SCENE');
    await wait(1100);

    console.log('9. Testing Car Journey Cutscene (captions only, zero dialogue box or Next button)...');
    const hasCarNext = await evalInBrowser(`Array.from(document.querySelectorAll('button')).some(b => /\\bNEXT\\b|CONTINUE DRIVE/i.test(b.textContent || ''))`);
    if (hasCarNext) throw new Error('Car journey must use captions only with zero dialogue Next buttons');
    const hasCarSub = await evalInBrowser(`document.body.innerText.includes("Six witnesses")`);
    if (!hasCarSub) throw new Error('Car journey bottom caption did not appear');
    await saveShot('16_3d_car_cutscene.png');
    await clickButtonContaining('SKIP SCENE');
    await wait(700);

    console.log('10. Testing Identity Reveal captions & Overlook Exploration...');
    await saveShot('17_3d_identity_reveal.png');
    await clickButtonContaining('SKIP SCENE');
    await wait(700);

    console.log('11. Testing Proposal Scene: "Will you be my girlfriend?" + 6-line NOT YET loop...');
    await clickButtonContaining('APPROACH PARTNER');
    // Wait for colleague walk animation to arrive & kneel directly onto question
    await wait(3200);
    const hasProposalQ = await evalInBrowser(`document.body.innerText.includes("Will you be my girlfriend?")`);
    if (!hasProposalQ) throw new Error('Expected exact question "Will you be my girlfriend?"');
    await saveShot('18_3d_proposal_kneeling.png');

    // Test recurring NOT YET pickup loop (3 clicks, no Ask again modal, no repeat, auto-returns to question)
    const seenPickups = [];
    for (let attempt = 1; attempt <= 3; attempt++) {
      await clickButtonContaining('NOT YET');
      await wait(450);
      const hasForbiddenModal = await evalInBrowser(`document.body.innerText.includes("LET HIM ASK AGAIN") || document.body.innerText.includes("Try again")`);
      if (hasForbiddenModal) throw new Error('NOT YET must NOT open an extra confirmation/retry dialog box');
      const pickupText = await evalInBrowser(`document.querySelector('[aria-live="polite"] p')?.textContent || ''`);
      if (!pickupText) throw new Error(`Expected bottom pickup line caption on NOT YET #${attempt}`);
      if (seenPickups.length > 0 && seenPickups[seenPickups.length - 1] === pickupText) {
        throw new Error(`Pickup line repeated consecutively: ${pickupText}`);
      }
      seenPickups.push(pickupText);
      if (attempt === 1) {
        await saveShot('18b_proposal_not_yet_pickup.png');
      }
      await wait(2500);
      const returnedToQ = await evalInBrowser(`document.body.innerText.includes("Will you be my girlfriend?")`);
      if (!returnedToQ) throw new Error(`Proposal question did not return naturally after NOT YET #${attempt}`);
    }
    console.log('  -> Rotated pickup lines cleanly:', seenPickups);

    // Select YES after multiple NOT YET attempts!
    await evalInBrowser(`(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'YES');
      if (!btn) throw new Error('YES button missing');
      btn.click();
    })()`);
    await wait(2900);

    console.log('12. Testing Romantic Seaside Dinner Date + Momos Plate + Photo + YES Club Ending...');
    await wait(2700); // auto-settles from walking to seated candlelit dinner with momos
    await saveShot('20_dinner_seated.png');

    await clickButtonContaining('TASTE A MOMO');
    await wait(450);
    const hasMomoComment = await evalInBrowser(`document.body.innerText.includes("forget your favourite")`);
    if (!hasMomoComment) throw new Error('Momo interaction caption did not appear');
    await saveShot('20b_dinner_momo_comment.png');

    await clickButtonContaining('TAKE FIRST DATE PHOTO');
    await wait(900);
    await saveShot('21_dinner_photo.png');

    await clickButtonContaining('GO TO CLUB CELEBRATION');
    await wait(4200); // 3-stage cinematic camera reveal + Girl walks onto dance floor with Mystery Man + all 6 friends
    const yesClubState = await evalInBrowser(`window.__CLUB_DEBUG__`);
    console.log('  -> YES Club state:', yesClubState);
    if (
      !yesClubState ||
      !yesClubState.hasMysteryMan ||
      !yesClubState.hasDj ||
      yesClubState.backgroundGuestCount !== 6 ||
      yesClubState.characterCount !== 8
    ) {
      throw new Error(`Expected DJ, 6 bg guests, Mystery Man + Girl + 6 friends in YES Club ending, got ${JSON.stringify(yesClubState)}`);
    }
    await clickButtonContaining('Hands Up');
    await wait(400);
    await saveShot('28_club_yes_ending.png');

    await clickButtonContaining('OPEN BIRTHDAY LETTER');
    await wait(600);
    const hasLetter = await evalInBrowser(`document.body.innerText.includes("To My Favorite Detective")`);
    if (!hasLetter) throw new Error('Final Birthday Letter failed to open in YES Club ending');
    await saveShot('22_final_birthday_letter.png');

    console.log('13. Verifying respectful NO Ending (direct to Club, NO dinner, Mystery Man ABSENT)...');
    await evalInBrowser(`(() => {
      const saved = JSON.parse(window.localStorage.getItem('celltax_3d_adventure_progression_v2') || '{}');
      saved.chapter = 'overlook_explore';
      saved.proposalOutcome = 'pending';
      saved.endingOutcome = 'pending';
      saved.dinnerCompleted = false;
      saved.datePhotoTaken = false;
      saved.clubReached = false;
      window.localStorage.setItem('celltax_3d_adventure_progression_v2', JSON.stringify(saved));
    })()`);
    await cdpSend('Page.reload');
    await wait(2000);
    await clickButtonContaining('APPROACH PARTNER');
    await wait(3200);
    await evalInBrowser(`(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'NO');
      if (!btn) throw new Error('NO button missing');
      btn.click();
    })()`);
    await wait(500);
    const hasDeclinedCap = await evalInBrowser(`document.body.innerText.includes("No pressure at all")`);
    if (!hasDeclinedCap) throw new Error('Respectful NO bottom caption failed to render');
    await wait(6400); // direct transition to NO Club ending + 3-stage camera sweep settles cleanly

    const noClubState = await evalInBrowser(`window.__CLUB_DEBUG__`);
    console.log('  -> NO Club state:', noClubState);
    if (
      !noClubState ||
      noClubState.hasMysteryMan !== false ||
      !noClubState.hasDj ||
      noClubState.backgroundGuestCount !== 6 ||
      noClubState.characterCount !== 7
    ) {
      throw new Error(`Mystery Man must be completely ABSENT (with DJ + 6 friends + Girl) in NO Club ending! got ${JSON.stringify(noClubState)}`);
    }
    await saveShot('29_club_no_ending.png');

    await clickButtonContaining('OPEN BIRTHDAY LETTER');
    await wait(500);
    const hasNoLetter = await evalInBrowser(`document.body.innerText.includes("Friends & Birthday Keepsake Gallery")`);
    if (!hasNoLetter) throw new Error('Birthday gallery failed to open in NO Club ending');
    await clickButtonContaining('CLOSE LETTER');
    await wait(300);

    // Verify top-HUD RESTART immediately replays cinematic hallway opening + SKIP INTRO works cleanly
    await evalInBrowser(`document.querySelector('button[aria-label="Restart adventure from beginning"]').click()`);
    await wait(600);
    const hasSkipIntro = await evalInBrowser(`document.body.innerText.includes("SKIP INTRO")`);
    if (!hasSkipIntro) throw new Error('Top-HUD RESTART button did not reset game back to hallway opening');
    await clickButtonContaining('SKIP INTRO');
    await wait(500);
    const skippedToRoom = await evalInBrowser(`document.body.innerText.includes("Witnesses: 0/6")`);
    if (!skippedToRoom) throw new Error('SKIP INTRO button did not transition cleanly into Investigation Room');

    if (consoleErrors.length > 0) throw new Error('Console errors detected: ' + consoleErrors.join(' | '));
    if (pageExceptions.length > 0) throw new Error('Uncaught page exceptions: ' + pageExceptions.join(', '));

    console.log('\n--- COMPLETE 3D ADVENTURE END-TO-END JOURNEY VERIFIED SUCCESSFULLY! ---');
  } finally {
    if (ws) ws.close();
    if (chromeProc) chromeProc.kill();
    try {
      if (fs.existsSync(USER_DATA_DIR)) fs.rmSync(USER_DATA_DIR, { recursive: true, force: true });
    } catch { }
  }
}

runVerification().catch((err) => {
  console.error('\n[VERIFICATION FAILED]:', err);
  process.exit(1);
});
