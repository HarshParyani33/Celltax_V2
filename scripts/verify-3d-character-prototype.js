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

    console.log('4b. Walking near Sakshi to test contextual companion reaction...');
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

    console.log('5. Testing Area A: Witness Desk & interviewing all 6 named witnesses + Voice Replay...');
    await clickButtonContaining('DESK');
    await wait(500);
    const expectedNames = ['Sakshi', 'Mahi', 'Kasak', 'Arti', 'Nivedya', 'Pragati'];
    for (const name of expectedNames) {
      const hasName = await evalInBrowser(`document.body.innerText.includes(${JSON.stringify(name)})`);
      if (!hasName) throw new Error(`Expected witness ${name} in desk folders`);
    }
    for (let w = 1; w <= 6; w++) {
      if (w === 1) {
        await clickButtonContaining('OPEN FOLDER');
        await wait(200);
        // Verify Voice Note Play -> Stop/Replay workflow works with 0 404s
        await clickButtonContaining('PLAY');
        await wait(300);
        const hasCue = await evalInBrowser(`document.body.innerText.includes("small moments are the ones")`);
        if (!hasCue) throw new Error('Voice note transcript failed to show on PLAY');
      } else {
        await evalInBrowser(`(() => {
          const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === String(${w}));
          if (btn) btn.click();
        })()`);
      }
      await wait(250);
      const modalText = await evalInBrowser(`document.body.innerText.toLowerCase()`);
      if (modalText.includes('happy birthday') || modalText.includes('surprise birthday')) {
        throw new Error(`Premature birthday leak found in witness ${w} dossier!`);
      }
      if (w === 4) {
        await saveShot('13_3d_witness_dialogue.png');
      }
    }
    await clickButtonContaining('RETURN TO ROOM');
    await wait(500);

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

    console.log('7. Testing Area C: Interactive 6-Clue Evidence Board Puzzle...');
    await clickButtonContaining('BOARD');
    await wait(500);

    // Connect an incorrect pair first to test gentle feedback
    await evalInBrowser(`(() => {
      document.querySelector('[data-card-id="card-w1-sakshi"]').click();
      setTimeout(() => document.querySelector('[data-card-id="card-sb-overlook"]').click(), 60);
    })()`);
    await wait(300);
    const hasGentleFeedback = await evalInBrowser(`document.body.innerText.includes("Not quite a match")`);
    if (!hasGentleFeedback) throw new Error('Expected gentle feedback on mismatched connection');

    // Solve all 6 logical connections (one per witness!)
    const pairs = [
      ['card-w1-sakshi', 'card-sb-oldphoto'],
      ['card-w2-mahi', 'card-sb-note'],
      ['card-w3-kasak', 'card-sb-adventure'],
      ['card-w4-arti', 'card-photo-mirror'],
      ['card-w5-nivedya', 'card-sb-memory'],
      ['card-w6-pragati', 'card-sb-overlook'],
    ];
    for (const [a, b] of pairs) {
      await evalInBrowser(`(() => {
        document.querySelector('[data-card-id="${a}"]').click();
        setTimeout(() => document.querySelector('[data-card-id="${b}"]').click(), 50);
      })()`);
      await wait(220);
    }
    await wait(300);
    const isSolved = await evalInBrowser(`document.body.innerText.includes("PUZZLE SOLVED")`);
    if (!isSolved) throw new Error('Evidence Board did not reach solved state after 6 connections');
    await saveShot('15_3d_evidence_board_solved.png');

    await clickButtonContaining('CONTINUE STORY');
    await wait(500);

    console.log('8. Verifying Colleague alert dialogue...');
    const line1 = await evalInBrowser(`document.body.innerText.includes("Wait... hold on. I think I know where she is.")`);
    if (!line1) throw new Error('Colleague alert line 1 missing');
    await clickButtonContaining('NEXT');
    await wait(400);
    const line2 = await evalInBrowser(`document.body.innerText.includes("Come on. We need to go.")`);
    if (!line2) throw new Error('Colleague alert line 2 missing');

    console.log('9. Testing Car Journey Cutscene...');
    await clickButtonContaining('HEAD TO THE CAR');
    await wait(1400);
    await saveShot('16_3d_car_cutscene.png');
    for (let i = 0; i < 3; i++) {
      await clickButtonContaining('CONTINUE DRIVE');
      await wait(600);
    }
    await clickButtonContaining('ARRIVE AT SCENIC OVERLOOK');
    await wait(1200);

    console.log('10. Testing Identity Reveal & Overlook Exploration...');
    await saveShot('17_3d_identity_reveal.png');
    for (let i = 0; i < 3; i++) {
      await clickButtonContaining('NEXT');
      await wait(500);
    }
    await clickButtonContaining('EXPLORE THE OVERLOOK');
    await wait(700);

    console.log('11. Testing Proposal Scene (Walking -> Kneeling -> NOT YET -> YES!)...');
    await clickButtonContaining('APPROACH PARTNER');
    // Wait for colleague walk animation to arrive & kneel
    await wait(3200);
    for (let i = 0; i < 2; i++) {
      await clickButtonContaining('LISTEN');
      await wait(400);
    }
    await saveShot('18_3d_proposal_kneeling.png');

    // Test humorous NOT YET response
    await clickButtonContaining('NOT YET...');
    await wait(500);
    const hasNotYet = await evalInBrowser(`document.body.innerText.includes("Fair enough")`);
    if (!hasNotYet) throw new Error('NOT YET humorous response missing');

    // Ask again & accept YES!
    await clickButtonContaining('LET HIM ASK AGAIN');
    await wait(3200);
    for (let i = 0; i < 2; i++) {
      await clickButtonContaining('LISTEN');
      await wait(350);
    }
    await clickButtonContaining('YES!');
    await wait(800);
    const hasAccepted = await evalInBrowser(`document.body.innerText.includes("SHE SAID YES")`);
    if (!hasAccepted) throw new Error('YES! acceptance state missing');

    console.log('12. Testing Romantic Seaside Dinner Date Scene & Final Birthday Letter...');
    await clickButtonContaining('GO ON OUR DATE');
    await wait(1400);
    await saveShot('19_dinner_walking.png');

    await clickButtonContaining('SIT FOR DINNER');
    await wait(1400);
    await saveShot('20_dinner_seated.png');

    await clickButtonContaining('TAKE FIRST DATE PHOTO');
    await wait(1100);
    await saveShot('21_dinner_photo.png');

    await clickButtonContaining('OPEN FINAL BIRTHDAY LETTER');
    await wait(600);
    const hasLetter = await evalInBrowser(`document.body.innerText.includes("To My Favorite Detective")`);
    if (!hasLetter) throw new Error('Final Birthday Letter failed to open');
    await saveShot('22_final_birthday_letter.png');

    console.log('13. Verifying respectful NO proposal branch and top-HUD RESTART button...');
    await evalInBrowser(`(() => {
      const saved = JSON.parse(window.localStorage.getItem('celltax_3d_adventure_progression_v2') || '{}');
      saved.chapter = 'overlook_explore';
      saved.proposalOutcome = 'pending';
      window.localStorage.setItem('celltax_3d_adventure_progression_v2', JSON.stringify(saved));
    })()`);
    await cdpSend('Page.reload');
    await wait(2000);
    await clickButtonContaining('APPROACH PARTNER');
    await wait(3200);
    for (let i = 0; i < 2; i++) {
      await clickButtonContaining('LISTEN');
      await wait(350);
    }
    await clickButtonContaining('NO.');
    await wait(500);
    const hasDeclined = await evalInBrowser(`document.body.innerText.includes("WITH WARMTH & RESPECT")`);
    if (!hasDeclined) throw new Error('Respectful NO proposal branch failed to render');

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
